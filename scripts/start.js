/* eslint-disable */

// Due to an impossible-to-fix bug in electron forge, this file will actually be executed and loaded twice. For this reason, we can not use const. - Jason 2025-06-27

// game objects
if (window.camera == null) {
    var camera = null;
    var light = null;
    var player = null;

    var endings = [];
    var cones = [];
    var jumppads = [];
    var driftPads = [];

    // game essentials
    var engine = null;
    var scene = null;

    // game variables
    var rotation = 0;
    var isTouchingDriftPad = false
    var currentMapId = ''
    var isMapLoaded = false
};