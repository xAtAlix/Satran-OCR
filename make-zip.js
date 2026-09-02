const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Extremely simple zip creator logic isn't trivial without a library.
// Since `zip` is not available, let's install `archiver` locally and use it to make the zip.
