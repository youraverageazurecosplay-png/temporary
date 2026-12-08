var loader = {
    spawn: [0,2,0],
    init: function() {
        const inits = this.loaderInput.inits || this.loaderInput.objects // .objects is deprecated. Backward compatibility.
        for (const init of inits) {
            a[init.fn](...init.args);
        }
    },
    post: function() {
        const posts = this.loaderInput.posts || []
        for (const post of posts) {
            a[post.fn](...post.args);
        }
    },
    reset: function() {
        this.section_id = 0;
        const resets = this.loaderInput.resets || []
        for (const reset of resets) {
            a[reset.fn](...reset.args);
        }
    },
    section_id: 0,
    section_update: function() {
        let PZ = player.position.z;
        const section = this.loaderInput.sections[this.section_id];
        if (section == null) return;
        if (PZ > section.pz) return;
        for (const task of section.tasks) {
            a[task.fn](...task.args);
        }
        this.section_id += 1
    },
    physics_update: function() {
    },
    render_update: function() {
        const section = this.loaderInput.sections[this.section_id];
        if (section == null) return;
        const activates = section.activates || [];
        for (const activate of activates) {
            const mesh = a.m(activate);
            for (const motionId in this.loaderInput.motions[activate]) {
                const setValue = this.loaderInput.motions[activate][motionId](mesh);
                switch (motionId) {
                    case 'posx': window.tsTriggers.setPosition(activate, 'x', setValue); break;
                    case 'posy': window.tsTriggers.setPosition(activate, 'y', setValue); break;
                    case 'posz': window.tsTriggers.setPosition(activate, 'z', setValue); break;
                    case 'rotx': window.tsTriggers.setRotation(activate, 'x', setValue); break;
                    case 'roty': window.tsTriggers.setRotation(activate, 'y', setValue); break;
                    case 'rotz': window.tsTriggers.setRotation(activate, 'z', setValue); break;
                    case 'sizx': window.tsTriggers.setScale(activate, 'x', setValue); break;
                    case 'sizy': window.tsTriggers.setScale(activate, 'y', setValue); break;
                    case 'sizz': window.tsTriggers.setScale(activate, 'z', setValue); break;
                }
            }
        }
    },
    // Following are invoked using a.mapFn(fn, ...args).
    refreshConstantController: function() {
        cc.refresh();
    },

    setIsSpinLocked(isLocked) {
        isSpinLocked = isLocked;
    },

    setDefaultSpeed: function(v) {
        cc.set_monkey("speed", default_speed * v);
    },
    setSpeed: function(v) {
        speed = v * default_speed;
    },
    resetSpeed: function() {    
        // speed = default_speed;
        speed = cc.get("speed", null);
    },

    setDefaultTurn: function(v) {
        cc.set_monkey("steer", default_steer * v);
    },
    setTurn: function(v) {
        steer = v * default_steer;
    },
    resetTurn: function() {
        // steer = default_steer;
        steer = cc.get("steer", null);
    },

    setDefaultJumpHeight: function(v) {
        cc.set_monkey("jumpHeight", v);
    },
    setJumpHeight(multiplier) {
        // jumpHeight = multiplier * default_jumpHeight;
        a.jh(multiplier);
    },
    resetJumpHeight() {
        // jumpHeight = default_jumpHeight;
        a.jh(null);
    },

    setDefaultJumpSpeed: function(v) {
        cc.set_monkey("jumpSpeed", v);
    },
    setJumpSpeed(multiplier) {
        // jumpSpeed = multiplier * default_jumpSpeed;
        a.js(multiplier);
    },
    resetJumpSpeed() {
        // jumpSpeed = default_jumpSpeed;
        a.js(null);
    },

    setDefaultPlayerSize(size) {
        const heightFactor = size == 1 ? 1 : 2;
        cc.set_monkey("player.scaling", {x: size, y: size * heightFactor * 0.16, z: size});
    },
    setPlayerSize(size) {
        const heightFactor = size == 1 ? 1 : 2;
        a.d(size, size * heightFactor * 0.16, size);
    },
    resetPlayerSize() {
        a.d(null, null, null);
    },

    setDefaultGravityX: function(x) {
        const gravity = cc.get("gravity", null);
        cc.set_monkey("gravity", {x: x, y: gravity.y, z: gravity.z});
    },
    setDefaultGravityY: function(y) {
        const gravity = cc.get("gravity", null);
        cc.set_monkey("gravity", {x: gravity.x, y: -y, z: gravity.z});
    },
    setDefaultGravityZ: function(z) {
        const gravity = cc.get("gravity", null);
        cc.set_monkey("gravity", {x: gravity.x, y: gravity.y, z: z});
    },
    setDefaultHemisphericLightIntensity: function(v) {
        cc.set_monkey("light.intensity", v);
    },
    setDefaultHeadlampIntensity: function(v) {
        cc.set_monkey("headlamp.intensity", v);
    },
    setDefaultHeadlampRange: function(v) {
        cc.set_monkey("headlamp.range", v);
    },

    setDefaultCameraDistancePercent: function(v) {
        cc.set_monkey("radius", v * default_radius);
    },
    setDefaultCameraVerticalPanDegrees: function(degrees) {
        cc.set_monkey("cameraDownAngle", degrees * 100);
    },
    setDefaultCameraHorizontalPanDegrees: function(degrees) {
        cc.set_monkey("cameraRightAngle", degrees * 100);
    },
    setCameraDistancePercent(percent) {
        a.cam_d(percent * default_radius);
    },
    resetCameraDistancePercent() {
        a.cam_d(null);
    },

    setCameraVerticalPanDegrees(degrees) {
        a.cam_cd(degrees);
    },
    resetCameraVerticalPanDegrees() {
        a.cam_cd(null);
    },

    setCameraHorizontalPanDegrees(degrees) {
        a.cam_cr(degrees);
    },
    resetCameraHorizontalPanDegrees() {
        a.cam_cr(null);
    },
}
