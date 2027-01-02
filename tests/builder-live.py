"""Run with Python Playwright and Chromium. No accounts or external services required."""
import io
import os
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from zipfile import ZipFile
from playwright.sync_api import sync_playwright

SITE = Path(__file__).resolve().parents[1] / 'site'


def package(files):
    buffer = io.BytesIO()
    with ZipFile(buffer, 'w') as archive:
        for name, source in files.items():
            archive.writestr('project/' + name, source)
    return dict(name='project.zip', mimeType='application/zip', buffer=buffer.getvalue())


def check(browser, url):
    page = browser.new_page(viewport={'width': 1366, 'height': 768})
    page.set_default_timeout(8000)
    live = page.frame_locator('#runFrame')
    future = page.frame_locator('#mirrorFrame')
    page.goto(url)
    page.set_input_files('#siteFile', package({
        'index.html': '<a href="details.html">Details</a>',
        'details.html': '<button id="next">Next</button><script src="action.js"></script>',
        'action.js': '\ndocument.getElementById("next").onclick=()=>{document.body.textContent="Complete"}',
    }))
    page.click('[data-dev=phone]')
    live.get_by_text('Details').click()
    box = page.locator('#runFrame').bounding_box()
    assert abs(box['width'] / box['height'] - 390 / 844) < .01
    page.click('#mapAction')
    page.click('#showFuture')
    future.get_by_text('Next').wait_for()
    assert live.get_by_text('Details').is_visible()
    page.click('#goNext')
    live.get_by_text('Next').click()
    page.click('#inspectAction')
    assert 'action.js · Line 2' in page.locator('#cpHint').inner_text()
    page.click('#goNext')
    live.get_by_text('Complete').wait_for()
    page.close()

    page = browser.new_page(viewport={'width': 1366, 'height': 768})
    page.set_default_timeout(8000)
    page.goto(url)
    page.set_input_files('#siteFile', dict(name='App.tsx', mimeType='text/plain', buffer=b'''
import React,{useState} from "react";
import {View,Button,Text} from "react-native";
export default function App(){
  const [n,set]=useState<number>(0);
  return <View><Text>{n} taps</Text>
    <Button title="Next" onPress={()=>set(n+1)}/></View>
}'''))
    live = page.frame_locator('#runFrame')
    live.get_by_text('Next').click()
    page.click('#inspectAction')
    editor = page.locator('#cpBody textarea')
    assert 'onPress' in editor.evaluate('t=>t.value.slice(t.selectionStart,t.selectionEnd)')
    editor.fill(editor.input_value().replace('n+1', 'n+2'))
    page.wait_for_function("document.querySelector('#cpStatus').textContent === 'Updated'")
    live.get_by_text('Next').click()
    page.click('#goNext')
    live.get_by_text('2 taps').wait_for()
    page.close()


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(SITE))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        with sync_playwright() as api:
            browser = api.chromium.launch(executable_path=os.getenv('CHROMIUM'))
            for builder in ('builder', 'website-builder'):
                check(browser, f'http://127.0.0.1:{server.server_port}/{builder}/?platform=android')
                print('PASS', builder)
            browser.close()
        server.shutdown()
