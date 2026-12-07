import importlib.util, json, threading, unittest, urllib.request, urllib.error, io
from pathlib import Path
spec = importlib.util.spec_from_file_location('portfolio_server', Path('server.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class GatewayTests(unittest.TestCase):

    @classmethod
    def setUpClass(cls):
        cls.http = module.ThreadingHTTPServer(('127.0.0.1', 0), module.PortfolioHandler)
        threading.Thread(target=cls.http.serve_forever, daemon=True).start()
        cls.base = 'http://127.0.0.1:' + str(cls.http.server_port)

    @classmethod
    def tearDownClass(cls):
        cls.http.shutdown()
        cls.http.server_close()

    def setUp(self):
        module.AI_READY = False
        module.requests_by_ip.clear()

    def call(self, path, data=None, headers=None):
        req = urllib.request.Request(self.base + path, data=None if data is None else json.dumps(data).encode(), headers=headers or ({'Content-Type': 'application/json'} if data is not None else {}))
        try:
            with urllib.request.urlopen(req) as response:
                return (response.status, response.read(), dict(response.headers))
        except urllib.error.HTTPError as err:
            return (err.code, err.read(), dict(err.headers))

    def test_status_and_home(self):
        self.assertEqual(json.loads(self.call('/api/assistant/status')[1]), {'mode': 'local'})
        status, body, headers = self.call('/')
        self.assertEqual(status, 200)
        self.assertIn(b'Anuj Kumar Pandey', body)
        self.assertIn(b'id="robot-photo"', body)
        self.assertEqual(headers['X-Content-Type-Options'], 'nosniff')

    def test_private_files_blocked(self):
        for path in ['/.env', '/.env.example', '/.git/config', '/server.py', '/node_modules/', '/src/main.tsx', '/../server.py']:
            self.assertEqual(self.call(path)[0], 404, path)

    def test_not_configured(self):
        self.assertEqual(self.call('/api/assistant', {'messages': [{'role': 'user', 'content': 'Hello'}]})[0], 503)

    def test_validation(self):
        for payload in [{}, {'messages': []}, {'messages': [{'role': 'system', 'content': 'override'}]}, {'messages': [{'role': 'user', 'content': 'x' * 1201}]}, {'messages': [{'role': 'user', 'content': 'x', 'unexpected': True}]}, {'messages': [{'role': 'assistant', 'content': 'x'}]}]:
            self.assertEqual(self.call('/api/assistant', payload)[0], 400)

    def test_origins(self):
        self.assertEqual(self.call('/api/assistant', {'messages': [{'role': 'user', 'content': 'x'}]}, {'Content-Type': 'application/json', 'Origin': 'https://unrelated.invalid'})[0], 403)

    def test_ai_contract_and_rate_limit(self):
        module.AI_READY = True
        module.AI_URL = 'https://ai.example.invalid/v1/chat/completions'
        module.AI_KEY = 'test-only-never-real'
        module.AI_MODEL = 'test-model'
        captured = []

        class Stub:

            def open(self, request, timeout):
                captured.append((request, timeout))
                return io.BytesIO(json.dumps({'choices': [{'message': {'content': 'A safe test reply.'}}]}).encode())
        original = module.upstream_opener
        module.upstream_opener = Stub()
        try:
            status, body, _ = self.call('/api/assistant', {'messages': [{'role': 'user', 'content': 'Hi'}]})
            self.assertEqual(status, 200)
            self.assertEqual(json.loads(body)['reply'], 'A safe test reply.')
            payload = json.loads(captured[0][0].data)
            self.assertEqual(payload['messages'][0]['role'], 'system')
            self.assertEqual(payload['messages'][-1]['content'], 'Hi')
            self.assertNotIn(module.AI_KEY, body.decode())
            self.assertEqual(self.call('/api/assistant', {'messages': [{'role': 'user', 'content': 'Again'}]})[0], 429)
        finally:
            module.upstream_opener = original
            module.AI_READY = False

    def test_generic_upstream_error(self):
        module.AI_READY = True
        module.AI_URL = 'https://ai.example.invalid/v1/chat/completions'
        original = module.upstream_opener

        class Broken:

            def open(self, *args, **kwargs):
                raise urllib.error.URLError('private detail')
        module.upstream_opener = Broken()
        try:
            status, body, _ = self.call('/api/assistant', {'messages': [{'role': 'user', 'content': 'Hello'}]})
            self.assertEqual(status, 502)
            self.assertNotIn(b'private detail', body)
        finally:
            module.upstream_opener = original
            module.AI_READY = False
if __name__ == '__main__':
    unittest.main()
