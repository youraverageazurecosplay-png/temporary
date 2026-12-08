/* eslint-disable */

// Jason 2025-06-27
// Due to an impossible-to-fix bug in electron forge, this file will actually be executed and loaded twice. For this reason, we can not use const.
// Jason 2025-09-14
// The pubpower scripts import an external script containing the global function 'a', so we need to transfer the properties of the aliasObject to the 'a' 
// This means that pubpower script will call "a(domain)" while our game code runs "a.p(...info)"
// So it is a hack to have the 'a' be both a function and an object.

var a = {};

var aliasObject = {
    p: function(q,r,s, imat, bounce, mass, friction, jump, air, isKiller, isDriftOn) {
    	window.tsTriggers.createPlatform(q,r,s, imat || 0, bounce || 0, mass, friction, jump, air, isKiller, isDriftOn);
    },
    y: function(q,r,s, imat, bounce, mass, friction, air, topr, isKiller, sd) {
        window.tsTriggers.createCylinder(q,r,s, imat || 0, bounce || 0, mass, friction, air, topr, isKiller, sd);
    },
    s: function(q,radius, imat, bounce, mass, friction, air, isKiller) {
        window.tsTriggers.createSphere(q, radius, imat, bounce, mass, friction, air, isKiller);
    },
    c: function(q, coneColor) {
        window.tsTriggers.createCone(q, coneColor || false);
    },
    e: function(q) {
        window.tsTriggers.createEnding(q);
    },
    o: function(q, r, imat) {
        window.tsTriggers.createOrnament(q, r, imat);
    },
    m: function(id) {
    	return scene.getMeshByName(id);
    },
    re: function(id, q, r, s) {
        const mesh = scene.getMeshByName(id);
        mesh.rotationQuaternion = null;
        mesh.rotation.x = r[1];
        mesh.rotation.y = r[0];
        mesh.rotation.z = r[2];
        mesh.cannonQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(mesh.rotation.y, mesh.rotation.x, mesh.rotation.z);
        mesh.position.x = q[0];
        mesh.position.y = q[1];
        mesh.position.z = q[2];
        mesh.scaling.x = s[0];
        mesh.scaling.y = s[1];
        mesh.scaling.z = s[2];
        if (mesh.legacyPhysicsImpostor != null) {
            mesh.legacyPhysicsImpostor.setLinearVelocity(new BABYLON.Vector3(0,0,0));
            mesh.legacyPhysicsImpostor.setAngularVelocity(new BABYLON.Vector3(0,0,0));
            mesh.legacyPhysicsImpostor.setScalingUpdated(true);
        }
    },
    g: function(x, y, z) {
        const vec = cc.get("gravity", {
            x: (x != null) ? x * default_gravity : null,
            y: (y != null) ? y * default_gravity : null,
            z: (z != null) ? z * default_gravity : null
        });
        gravity = window.tsTriggers.getUnderscoreAddedToVector3(vec);
        window.tsTriggers.setGravity(window.tsTriggers.getUnderscoreRemovedFromVector3(vec))
    },
    d: function(x,y,z) {
        const playerScaling = cc.get("player.scaling", {x,y,z});
        const adjustedScaling = new BABYLON.Vector3(playerScaling.x, playerScaling.y / 0.16, playerScaling.z);
        window.tsTriggers.setPlayerScaling(adjustedScaling)
    },
    cur_d: function(new_value) {
        if (new_value == "get") {
            return plane_cam_d;
        } else {
            plane_cam_d = new_value;
        }
    },
    cur_cd: function(new_value) {
        if (new_value == "get") {
            return plane_cam_cd;
        } else {
            plane_cam_cd = new_value;
        }
    },
    cam_d: function(_radius) {
        let cam_d = cc.get("radius", _radius);
        let cam_cd = cc.get("cameraDownAngle", this.cur_cd("get"));

        cam_horizontal = cam_d * cam_d;
        cam_cd = Math.min(Math.max(-1.135, cam_cd), 1.135);
        cam_vertical = cam_horizontal * Math.tan(cam_cd * 1.3);
        cam_depression = cam_cd;
        this.cur_d(cam_d);
    },
    cam_cd: function(_cameraDownAngle) {
        let cam_d = cc.get("radius", this.cur_d("get"));
        let cam_cd = cc.get("cameraDownAngle", (_cameraDownAngle != null) ? _cameraDownAngle * Math.PI / 180 : null);

        cam_horizontal = cam_d * cam_d;
        cam_cd = Math.min(Math.max(-1.135, cam_cd), 1.135);
        cam_vertical = cam_horizontal * Math.tan(cam_cd * 1.3);
        cam_depression = cam_cd;
        this.cur_cd(cam_cd);
    },
    cam_cr: function(_cameraRightAngle) {
        cameraRightAngle = cc.get("cameraRightAngle", (_cameraRightAngle != null) ? _cameraRightAngle * Math.PI / 180 : null);
    },
    t: function(x,y,z) {
        const upVector = cc.get("camera.upVector", {x,y,z});
        const upVectorConverted = window.tsTriggers.getUnderscoreRemovedFromVector3(upVector);
        camera.upVector = new BABYLON.Vector3(upVectorConverted.x, upVectorConverted.y, upVectorConverted.z);
    },
    mov: function(id, axis, value) {
        window.tsTriggers.changePosition(id, axis, value * default_speed);
    },
    rot: function(id, axis, value) {
        window.tsTriggers.changeRotation(id, axis, value * default_steer);
    },
    siz: function(id, axis, value) {
        window.tsTriggers.changeScale(id, axis, value / 100);
    },
    // change
    changeRotation: function(id, axis, value) {
        window.tsTriggers.changeRotation(id, axis, value);
    },
    changePosition: function(id, axis, value) {
        window.tsTriggers.changePosition(id, axis, value);
    },
    changeScale: function(id, axis, value) {
        window.tsTriggers.changeScale(id, axis, value);
    },
    // set
    setPosition: function(id, axis, value) {
        window.tsTriggers.setPosition(id, axis, value);
    },
    setRotation: function(id, axis, value) {
        window.tsTriggers.setRotation(id, axis, value);
    },
    setScale: function(id, axis, value) {
        window.tsTriggers.setScale(id, axis, value);
    },
    // etc
    fov_mul2: function(_mul2) {
        const mul2 = cc.get("camera.fov mul2", _mul2);
        fov.set_mul2(mul2);
    },
    u: function(id) {
        window.tsTriggers.markObjectAsMovable(id)
    },
    ogReset: function(id) {
        const mesh = scene.getMeshByName(id);
        mesh.cannonQuaternion = BABYLON.Quaternion.RotationYawPitchRoll(mesh.rotation.y, mesh.rotation.x, mesh.rotation.z);
        if (mesh.legacyPhysicsImpostor != null) mesh.legacyPhysicsImpostor.setScalingUpdated(true);
    },
    msg_set: function(text) {
        window.tsTriggers.setInGameMessage(text)
    },
    msg_del: function() {
        window.tsTriggers.hideInGameMessage()
    },
    js: function(v) {
        jumpSpeed = cc.get("jumpSpeed", v);
    },
    jh: function(v) {
        jumpHeight = cc.get("jumpHeight", v);
    },
    og: function(mat, p1,p2,p3, r1,r2,r3, s1,s2,s3) {
        const mat_map = {
            ice: 0,
            fire: 5,
            green: 6,
            brown: 7,
            water: 8,
            black: 9,
            invisible: -1,
            fall: 0
        }
        if (mat != "fall") {
            this.p([p1 * (-1),p2,p3], [r1*(Math.PI / 180),r2*(Math.PI / 180),r3*(Math.PI / 180)], [s1,s2,s3], mat_map[mat] || 0);
        } else {
            this.p([p1 * (-1),p2,p3], [r1*(Math.PI / 180),r2*(Math.PI / 180),r3*(Math.PI / 180)], [s1,s2,s3], mat_map[mat] || 0, 1, 0.2, 0);
        }
    },
    og_end: function(p1, p2, p3, yr) {
        this.e([p1,p2,p3]);
    },
    og_c: function(positionX, positionY, positionZ) {
        window.tsTriggers.createOGCone(positionX, positionY, positionZ, 0, 0, 0, 0.5, 1)
    },
    og_y: function(positionX, positionY, positionZ, rotationY, rotationX, rotationZ, rad, hei) {
        window.tsTriggers.createOGCylinder(positionX, positionY, positionZ, rotationY, rotationX, rotationZ, rad, hei)
    },
    og_tree: function(positionX, positionY, positionZ) {
        window.tsTriggers.createOGTree(positionX, positionY, positionZ)
    },
    mapFn: function(functionName, ...args) {
        map[functionName](...args);
    },
}

var update = {
	set_gravity: function(val) {
        a.g(0, val / default_gravity, 0)
	},
}

var fov = {
	set_mul2: function(value) {
		window.tsTriggers.setMapFieldOfViewMultiplier(value)
	},
}

var cleanup = {
	run: function(full_reset) {
        window.tsTriggers.cleanup()
	}
}

var decorations = {
    rgba_mat: function(r,g,b,a, backFaceCulling=false) {
        return window.tsTriggers.createRgbaMaterial({r,g,b,a}, backFaceCulling);
    },
    hexToRgb: function(hexCommaAlpha) {
        return window.tsTriggers.hexCommaAlphaToRgba(hexCommaAlpha);
    }
}

