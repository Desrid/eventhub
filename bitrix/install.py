"""Drive the official Bitrix web installer. Does not modify vendor code or license checks."""
import ast
import http.cookiejar
import os
import re
import time
import urllib.parse
import urllib.request
from html.parser import HTMLParser


class Form(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.fields = {}
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag != "input" or not attrs.get("name"):
            return
        kind = attrs.get("type", "text").lower()
        if kind in ("checkbox", "radio") and "checked" not in attrs:
            return
        if kind == "submit" and attrs["name"] != "StepNext":
            return
        self.fields[attrs["name"]] = attrs.get("value", "")


def ajax_fields(html, fields):
    """Only parse the installer's declarative Post({...}) values; never eval JavaScript."""
    match = re.search(r"ajaxForm\.Post\(\s*(\{.*?\})\s*,", html, re.S)
    if not match:
        raise RuntimeError("Installer returned an unexpected AJAX response")
    values = ast.literal_eval(match.group(1))
    for key, value in values.items():
        if key not in ("nextStep", "nextStepStage", "updateSteps", "updatesCount", "installedUpdatesCount"):
            raise RuntimeError("Unknown installer transition field")
        fields["__wiz_" + key] = str(value)
    fields.pop("StepNext", None)
    return fields


def install():
    url = os.environ.get("BITRIX_INSTALL_URL", "http://127.0.0.1/")
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
    for attempt in range(60):
        try:
            html = opener.open(url, timeout=20).read().decode("utf-8")
            break
        except OSError:
            time.sleep(1)
    else:
        raise RuntimeError("Bitrix web server did not become ready")
    fields = {}
    last_step = None
    password = os.environ.get("BITRIX_ADMIN_PASSWORD", "EventHub-local-2026")
    for _ in range(1600):
        if "[response]" in html:
            fields = ajax_fields(html, fields)
        else:
            fields = Form(html).fields
            step = fields.get("CurrentStepID")
            if step == "select_wizard":
                # The core and admin account are installed. A public Bitrix site is not needed.
                print("Bitrix core and administrator installed", flush=True)
                return
            if step == last_step:
                raise RuntimeError("Bitrix installer could not advance from " + str(step))
            last_step = step
            print("Bitrix installer: " + str(step), flush=True)
            if step == "agreement":
                fields["__wiz_agree_license"] = "Y"
            elif step == "check_license_key":
                # Use the official trial; do not register a person or send contact details.
                fields["__wiz_lic_key_variant"] = ""
            elif step == "create_database":
                fields.update({
                    "__wiz_host": os.environ.get("BITRIX_DB_HOST", "bitrix-db"),
                    "__wiz_create_user": "N", "__wiz_create_database": "N",
                    "__wiz_user": os.environ.get("BITRIX_DB_USER", "eventhub"),
                    "__wiz_password": os.environ.get("BITRIX_DB_PASSWORD", "eventhub-local"),
                    "__wiz_database": os.environ.get("BITRIX_DB_NAME", "eventhub_bitrix"),
                })
            elif step == "create_admin":
                fields.update({"__wiz_login": "admin", "__wiz_admin_password": password,
                               "__wiz_admin_password_confirm": password, "__wiz_email": "admin@eventhub.test",
                               "__wiz_user_name": "EventHub", "__wiz_user_surname": "Admin"})
            if not step:
                raise RuntimeError("Bitrix installer form was not found")
        data = urllib.parse.urlencode(fields).encode()
        html = opener.open(urllib.request.Request(url, data=data), timeout=180).read().decode("utf-8")
    raise RuntimeError("Bitrix installer exceeded the transition limit")


if __name__ == "__main__":
    install()
