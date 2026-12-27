# Browser test

Tests OpenWebif in a real browser. It runs in an enigma2 container on port 8101 with demo data
and a clock that starts at 2026-12-15 20:10.

- `pages.spec.mjs` opens every page in classic and modern, on a desktop and a phone. The demo data must be
  visible, without JavaScript errors and failed requests. The pictures are attached to the report.
- `timer.spec.mjs`, `bouqueteditor.spec.mjs`, `autotimer.spec.mjs` and `epgrefresh.spec.mjs` use the
  interface like a user does and check the result on the box.
- `interface.spec.mjs` tests web TV, remote control, packages and more, `ui.spec.mjs` the new page in `/ui/`.
- `web.spec.mjs` checks the answers of `/web/...` and `/bouqueteditor/web/...`, which are used by apps.

The expected results are in `tests/expected`. After an intended change run `npm run update` and look
at the difference before you commit it.

## Usage

Needs Docker, Node.js and these checkouts next to this repository:

- `enigma2-plugin-test` from openatv, for `DemoData`
- `oe-alliance-plugins/AutoTimer` and `oe-alliance-plugins/EPGRefresh` from oe-alliance-plugins

    npm install
    npx playwright install chromium-headless-shell
    npm run up        # build and start the container
    npm test
    npm run report
    npm run down

Restart the container after changing the plugin: `npm run down && npm run up`.

Other folders can be set with `PLUGIN`, `DEMODATA`, `AUTOTIMER` and `EPGREFRESH`, the port with `BOX_PORT`:

    PLUGIN=/path/to/OpenWebif/plugin npm run up

Pages are listed in `PAGES` in `tests/pages.spec.mjs`. Only add pages that
show something, never ones that restart the box or delete data.
