"""Exercise the built calculator in Chromium at its deployed subpath."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
import tempfile
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def exercise(browser, url, shots, width):
    page = browser.new_page(viewport={"width": width, "height": 880})
    errors = []
    requests = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("request", lambda request: requests.append(request.url))
    get = lambda key: page.locator("#" + key)
    edit = lambda key, value: get(key).fill(str(value))
    check = lambda key, value: expect(get(key)).to_have_text(value)
    page.goto(url)
    check("verdict", "Repair saves $120.00")
    check("limit", "$360.00")
    check("duration", "32 months")
    check("repair-total", "$600.00")
    check("replace-total", "$720.00")
    assert get("quote").bounding_box()["y"] < 800
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    page.screenshot(path=shots / f"fridge-{width}.png", full_page=True)
    requests.clear()
    edit("quote", 360)
    check("verdict", "Even to the cent")
    edit("quote", 400)
    check("verdict", "Replace saves $40.00")
    edit("years", 5)
    check("limit", "$450.00")
    check("verdict", "Repair saves $50.00")
    if width < 800:
        get("jump").click()
        expect(get("receipt")).to_be_focused()
    get("reset").click()
    page.locator("#choices button").first.click()
    expect(get("years")).to_have_value("2")
    check("verdict", "Replace saves $60.00")
    page.locator("#running summary").click()
    edit("electricity", 1)
    check("limit", "None")
    check("duration", "Never")
    edit("electricity", -1)
    expect(get("result")).to_be_hidden()
    expect(get("issue-electricity")).to_be_visible()
    edit("electricity", 0)
    check("limit", "$240.00")
    page.locator("#fees summary").click()
    edit("extras", 100)
    edit("rebate", 1301)
    expect(get("error")).to_contain_text("Rebate")
    edit("rebate", 100)
    check("verdict", "Even to the cent")
    get("appliance").select_option("washer")
    expect(get("run-note")).to_contain_text("$58.25 less")
    check("verdict", "Replace saves $184.75")
    get("appliance").select_option("custom")
    expect(get("result")).to_be_hidden()
    for key, n in [("quote", 50), ("price", 300), ("years", 3), ("lifespan", 9)]:
        edit(key, n)
    check("verdict", "Repair saves $50.00")
    edit("years", 12)
    expect(get("rows")).to_contain_text("More new units")
    check("verdict", "Repair saves $350.00")
    with page.expect_download() as download:
        get("save").click()
    doc = download.value.path().read_text()
    assert "Repair saves $350.00" in doc
    assert "My appliance" in doc and "12 years" in doc
    assert page.evaluate("localStorage.length + sessionStorage.length") == 0
    assert not requests, requests
    assert page.url == url
    page.emulate_media(media="print")
    expect(get("print")).to_be_hidden()
    expect(get("math")).to_be_visible()
    expect(get("print-note")).to_be_visible()
    page.emulate_media(media="screen")
    page.goto(url+"#a=2359704&b=4005825&oldKwh=552&newKwh=389.25")
    expect(get("handoff")).to_contain_text("unverified")
    expect(get("quote")).to_have_value("240")
    expect(get("oldKwh")).to_have_value("552")
    expect(get("newKwh")).to_have_value("389.25")
    expect(get("back-models")).to_have_attribute("href", "https://coolcode.ca/applianceplate/#a=2359704&b=4005825&similar=0")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    get("appliance").select_option("dryer")
    expect(get("handoff")).to_be_hidden()
    assert page.url == url
    page.goto(url+"#a=2359704&b=4005825&oldKwh=552&newKwh=389.25&quote=1")
    expect(get("handoff")).to_contain_text("Could not read")
    expect(get("back-models")).to_be_hidden()
    expect(get("oldKwh")).to_have_value("800")
    get("reset").click()
    expect(get("handoff")).to_be_hidden()
    expect(get("quote")).to_have_value("240")
    check("verdict", "Repair saves $120.00")
    assert page.url == url
    assert not errors, errors
    page.close()


def main():
    shots = ROOT / "browser-checks"
    shots.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        shutil.copytree(ROOT / "dist", Path(tmp) / "repairreceipt")
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=tmp))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"))
                for width in (1280, 360):
                    exercise(browser, f"http://127.0.0.1:{server.server_port}/repairreceipt/", shots, width)
                browser.close()
            print("Repair Receipt passed on desktop and phone layouts.")
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    main()
