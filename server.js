'use strict';

// Workdesk server. Started by workdesk-server.vbs / "Start Workdesk.cmd" as `node server.js` (the launchers look for
// exactly that command line, so keep this file name). The code lives in server/.

require('./server/app').createApp().start();
