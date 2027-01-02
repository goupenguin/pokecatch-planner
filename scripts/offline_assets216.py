# Blob workers load importScripts outside page.route in Firefox.
import atexit,threading
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
class Assets(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory='chrome',**kwargs)
 def log_message(self,*args):pass
 def do_GET(self):
  if not self.path.endswith(('.js','.json')):return self.send_error(404)
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),Assets)
threading.Thread(target=server.serve_forever,daemon=True).start()
atexit.register(server.server_close)
atexit.register(server.shutdown)
origin='http://127.0.0.1:'+str(server.server_port)
