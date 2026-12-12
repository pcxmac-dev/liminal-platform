"""Exercise the real page handler and HTTP parser in memory. No test opens a listener."""
import socket
from http.client import HTTPConnection
from io import BytesIO

import pytest

from liminal_libs import deployment, web
from liminal_libs.apps.scope import Scope


class Wire:
    """The bytes sent to one end of a connection are read at the other."""

    def __init__(self, handler=None, request=None):
        self.handler = handler
        self.request = request
        self.sent = bytearray()
        self.timeout = None

    def gettimeout(self):
        return self.timeout

    def settimeout(self, timeout):
        self.timeout = timeout

    def sendall(self, data):
        self.sent.extend(data)

    def makefile(self, mode, buffering=-1):
        assert mode == "rb"
        if self.handler is None:
            return BytesIO(self.request)
        peer = Wire(request=bytes(self.sent))
        self.sent.clear()
        self.handler(peer, ("127.0.0.1", 8776), None)
        return BytesIO(peer.sent)

    def close(self):
        pass


@pytest.fixture(autouse=True)
def offline(monkeypatch, tmp_path, no_outside):
    """Do the desktop checks against a local stand-in. Each test starts a fresh process policy."""
    monkeypatch.setenv("HOME", str(tmp_path))
    monkeypatch.setenv("USERPROFILE", str(tmp_path))
    monkeypatch.setenv("LIMINAL_HOME", str(tmp_path))
    monkeypatch.setenv("LIMINAL_DB", str(tmp_path / "store" / "data" / "liminal.db"))
    monkeypatch.setenv("LIMINAL_PLUGINS", str(tmp_path / "plugins"))
    monkeypatch.setenv("LIMINAL_DEPLOYMENT", "desktop")
    monkeypatch.setattr(Scope, "find", classmethod(lambda cls, *a, **kw: cls.local(tmp_path)))
    monkeypatch.setattr(deployment, "_mode", None)
    monkeypatch.setattr(deployment, "_log", lambda message: None)
    monkeypatch.setattr(deployment, "_euid", lambda: 1000)
    monkeypatch.setattr(deployment, "_local_presence", lambda: True)
    monkeypatch.setattr(deployment, "_tunnel", lambda: False)
    # The registry imports urllib3, which probes IPv6 by binding ::1 at import.
    monkeypatch.setattr(socket, "has_ipv6", False)

    handlers = {}

    class Server:
        def __init__(self, address, handler):
            assert address == ("127.0.0.1", 0)
            self.server_address = ("127.0.0.1", 8775)
            assert self.server_address not in handlers
            handlers[self.server_address] = handler

        def serve_forever(self):
            pass

        def shutdown(self):
            pass

        def server_close(self):
            del handlers[self.server_address]

    def connect(client):
        if (client.host, client.port) not in handlers:
            no_outside.append("HTTPConnection to an unknown server")
            raise AssertionError(no_outside[-1])
        client.sock = Wire(handlers[client.host, client.port])

    monkeypatch.setattr(web, "Server", Server)
    monkeypatch.setattr(HTTPConnection, "connect", connect)
