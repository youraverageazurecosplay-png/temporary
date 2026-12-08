var map = {
    title: "Scorpion",
    song: "env2",
    maker: "Kazil",
    spawn: [0, 0.5, 0],
    init: function() {
        a.p([-1, 1, -4.5], [0, 0, -1.57], [2, 0.4, 11]);
        a.p([0, -5, -20.16], [0, 0, 0], [6, 0.4, 10]);
        a.p([2.61, -5.1, -26.38], [-0.79, 0, 0], [6, 0.4, 10]);
        a.p([9.05, -5.2, -28.93], [-1.57, 0, 0], [6, 0.4, 10]);
        a.p([15.35, -5.5, -13.88], [-3.93, 0, 0], [6, 0.4, 10]);
        a.p([-15.86, -5.8, -24.28], [-3.14, 0, 0], [6, 0.4, 18]);
        a.p([15.26, -5.3, -26.33], [-2.36, 0, 0], [6, 0.4, 10]);
        a.p([1, -5.6, -10.33], [-1.57, 0, 0], [4.2, 0.4, 26]);
        a.p([-13.63, -5.7, -13.54], [-2.36, 0, 0], [5, 0.4, 10]);
        a.p([-11.9, -7.78, -145.5], [0, 0, 0], [4, 0.4, 18]);
        a.p([0, 0, -4.5], [0, 0, 0], [2, 0.4, 11]);
        a.p([17.83, -5.4, -20.08], [-3.14, 0, 0], [6, 0.4, 10]);
        a.p([-15.86, -4.72, -36.49], [-3.14, -0.35, 0], [4, 0.4, 7]);
        a.p([-11.9, -6.01, -232.76], [0, 0.35, 0], [4, 0.4, 14]);
        a.p([-15.76, -5.8, -67.41], [-3.14, 0, 0], [6, 0.4, 14]);
        a.p([-14.02, -0.23, -117.26], [0, 0, 0], [6, 0.4, 10]);
        a.p([-11.73, -5.85, -84.51], [-3.14, 0, 0], [4, 0.4, 7]);
        a.p([-11.88, -3.2, -296.56], [0, 0.44, 0], [4, 0.4, 4]);
        a.p([-11.88, -0.94, -299.63], [0, 0.87, 0], [4, 0.4, 4]);
        a.p([-11.88, 2.42, -301.49], [0, 1.31, 0], [4, 0.4, 4]);
        a.p([-11.88, 6.28, -301.57], [0, 1.75, 0], [4, 0.4, 4]);
        a.p([-11.88, 8.37, -294.84], [0, 0, 0], [4, 0.4, 12.94]);
        a.p([-9.26, -7.87, -199.5], [0, 0, 0], [4, 0.4, 18]);
        a.p([-10.03, -6.25, -145.5], [0, 0, -1.57], [4, 0.4, 18]);
        a.p([-11.88, -3.94, -286.13], [0, 0, 0], [4, 0.4, 18]);
        a.p([-9.26, -7.82, -163.5], [0, 0, 0], [4, 0.4, 18]);
        a.p([-11.9, -7.87, -181.5], [0, 0, 0], [4, 0.4, 18]);
        a.p([-11.9, -8.16, -217.5], [0, 0, 0], [4, 0.4, 18]);
        a.p([-11.9, -3.73, -258.21], [-3.14, 0, 0], [8, 0.4, 38]);
        a.p([-13.24, 7.52, -291.75], [-1.22, 1.57, 0], [4, 0.4, 2.04]);
        a.p([-10.36, 7.43, -291.75], [1.22, 1.57, 0], [4, 0.4, 2.04]);
        a.p([-15.7, -5.85, -77.53], [-3.14, 0, 0], [4, 0.4, 7]);
        a.p([-11.63, -5.9, -94.99], [-3.14, 0, 0], [6, 0.4, 14]);
        a.p([-14.21, -3.45, -134.89], [0, -0.23, 0], [4, 0.4, 26]);
        a.c([-8.85, -3.14, -273.84]);
        a.c([-8.85, -3.14, -263.84]);
        a.c([-8.66, -3.08, -254]);
        a.c([-15.1, -3.14, -268.84]);
        a.c([-15.09, -3.14, -258.84]);
        a.e([-11.86, 7.34, -289.28]);
    },
    post: function() {
        a.u('P0');
        a.u('P1');
        a.u('P2');
        a.u('P3');
        a.u('P4');
        a.u('P5');
        a.u('P6');
        a.u('P7');
        a.u('P8');
        a.u('P9');
        a.u('P10');
        a.u('P11');
        a.u('P12');
        a.u('P13');
        a.u('P14');
        a.u('P15');
        a.u('P16');
        a.u('P17');
        a.u('P18');
        a.u('P19');
        a.u('P20');
        a.u('P21');
        a.u('P22');
        a.u('P23');
        a.u('P24');
        a.u('P25');
        a.u('P26');
        a.u('P27');
        a.u('P28');
        a.u('P29');
        a.u('P30');
        a.u('P31');
        a.u('P32');
        a.u('P33');
        a.u('C0');
        a.u('C1');
        a.u('C2');
        a.u('C3');
        a.u('C4');
    },
    section_id: 0,
    section_update: function() {
        let PZ = player.position.z;
        switch (this.section_id) {
            case 0:
                if (PZ < -15.530000000000001) {
                    steer = default_steer * 2.0;
                    this.section_id += 1
                }
                break;
            case 1:
                a.m('P0').undefined += undefined;
                a.m('P1').undefined += undefined;
                a.m('P2').undefined += undefined;
                a.m('P3').undefined += undefined;
                a.m('P4').undefined += undefined;
                a.m('P5').undefined += undefined;
                a.m('P6').undefined += undefined;
                a.m('P7').undefined += undefined;
                a.m('P8').undefined += undefined;
                a.m('P9').undefined += undefined;
                a.m('P10').undefined += undefined;
                a.m('P11').undefined += undefined;
                a.m('P12').undefined += undefined;
                a.m('P13').undefined += undefined;
                a.m('P14').undefined += undefined;
                a.m('P15').undefined += undefined;
                a.m('P16').undefined += undefined;
                a.m('P17').undefined += undefined;
                a.m('P18').undefined += undefined;
                a.m('P19').undefined += undefined;
                a.m('P20').undefined += undefined;
                a.m('P21').undefined += undefined;
                a.m('P22').undefined += undefined;
                a.m('P23').undefined += undefined;
                a.m('P24').undefined += undefined;
                a.m('P25').undefined += undefined;
                a.m('P26').undefined += undefined;
                a.m('P27').undefined += undefined;
                a.m('P28').undefined += undefined;
                a.m('P29').undefined += undefined;
                a.m('P30').undefined += undefined;
                if (PZ < -32.39) {
                    steer = default_steer;
                    this.section_id += 1
                }
                break;
            case 2:
                if (PZ < -38.54) {
                    update.set_gravity(default_gravity * 0.15);
                    speed = default_speed * 1.0;
                    this.section_id += 1
                }
                break;
            case 3:
                a.m('P0').undefined += undefined;
                a.m('P1').undefined += undefined;
                a.m('P2').undefined += undefined;
                a.m('P3').undefined += undefined;
                a.m('P4').undefined += undefined;
                a.m('P5').undefined += undefined;
                a.m('P6').undefined += undefined;
                a.m('P7').undefined += undefined;
                a.m('P8').undefined += undefined;
                a.m('P9').undefined += undefined;
                a.m('P10').undefined += undefined;
                a.m('P11').undefined += undefined;
                a.m('P12').undefined += undefined;
                a.m('P13').undefined += undefined;
                a.m('P14').undefined += undefined;
                a.m('P15').undefined += undefined;
                a.m('P16').undefined += undefined;
                a.m('P17').undefined += undefined;
                a.m('P18').undefined += undefined;
                a.m('P19').undefined += undefined;
                a.m('P20').undefined += undefined;
                a.m('P21').undefined += undefined;
                a.m('P22').undefined += undefined;
                a.m('P23').undefined += undefined;
                a.m('P24').undefined += undefined;
                a.m('P25').undefined += undefined;
                a.m('P26').undefined += undefined;
                a.m('P27').undefined += undefined;
                a.m('P28').undefined += undefined;
                a.m('P29').undefined += undefined;
                a.m('P30').undefined += undefined;
                if (PZ < -40.96) {
                    update.set_gravity(default_gravity);
                    speed = default_speed;
                    this.section_id += 1
                }
                break;
            case 4:
                if (PZ < -41.09) {
                    update.set_gravity(default_gravity * 0.08);
                    speed = default_speed * 2.0;
                    this.section_id += 1
                }
                break;
            case 5:
                a.m('P0').undefined += undefined;
                a.m('P1').undefined += undefined;
                a.m('P2').undefined += undefined;
                a.m('P3').undefined += undefined;
                a.m('P4').undefined += undefined;
                a.m('P5').undefined += undefined;
                a.m('P6').undefined += undefined;
                a.m('P7').undefined += undefined;
                a.m('P8').undefined += undefined;
                a.m('P9').undefined += undefined;
                a.m('P10').undefined += undefined;
                a.m('P11').undefined += undefined;
                a.m('P12').undefined += undefined;
                a.m('P13').undefined += undefined;
                a.m('P14').undefined += undefined;
                a.m('P15').undefined += undefined;
                a.m('P16').undefined += undefined;
                a.m('P17').undefined += undefined;
                a.m('P18').undefined += undefined;
                a.m('P19').undefined += undefined;
                a.m('P20').undefined += undefined;
                a.m('P21').undefined += undefined;
                a.m('P22').undefined += undefined;
                a.m('P23').undefined += undefined;
                a.m('P24').undefined += undefined;
                a.m('P25').undefined += undefined;
                a.m('P26').undefined += undefined;
                a.m('P27').undefined += undefined;
                a.m('P28').undefined += undefined;
                a.m('P29').undefined += undefined;
                a.m('P30').undefined += undefined;
                if (PZ < -58.489999999999995) {
                    update.set_gravity(default_gravity);
                    speed = default_speed;
                    this.section_id += 1
                }
                break;
            case 6:
                if (PZ < -74.05) {
                    this.section_id += 1
                }
                break;
            case 7:
                a.changePosition('P31', 'x', 0.12);
                if (PZ < -81.58999999999999) {
                    this.section_id += 1
                }
                break;
            case 8:
                if (PZ < -88.00999999999999) {
                    this.section_id += 1
                }
                break;
            case 9:
                a.changePosition('P32', 'y', 0.15000000000000002);
                a.changePosition('P32', 'z', -0.25);
                a.changeRotation('P32', 'x', 0.005000000000000001);
                a.changePosition('P32', 'x', -0.05);
                if (PZ < -102.03) {
                    this.section_id += 1
                }
                break;
            case 10:
                if (PZ < -121.72) {
                    update.set_gravity(default_gravity * 1.7);
                    this.section_id += 1
                }
                break;
            case 11:
                a.changeRotation('P33', 'z', -0.013000000000000001);
                if (PZ < -148.14000000000001) {
                    update.set_gravity(default_gravity);
                    this.section_id += 1
                }
                break;
            case 12:
                if (PZ < -148.67999999999998) {
                    update.set_gravity(default_gravity * 3.0);
                    this.section_id += 1
                }
                break;
            case 13:
                a.m('P0').undefined += undefined;
                a.m('P1').undefined += undefined;
                a.m('P2').undefined += undefined;
                a.m('P3').undefined += undefined;
                a.m('P4').undefined += undefined;
                a.m('P5').undefined += undefined;
                a.m('P6').undefined += undefined;
                a.m('P7').undefined += undefined;
                a.m('P8').undefined += undefined;
                a.m('P9').undefined += undefined;
                a.m('P10').undefined += undefined;
                a.m('P11').undefined += undefined;
                a.m('P12').undefined += undefined;
                a.m('P13').undefined += undefined;
                a.m('P14').undefined += undefined;
                a.m('P15').undefined += undefined;
                a.m('P16').undefined += undefined;
                a.m('P17').undefined += undefined;
                a.m('P18').undefined += undefined;
                a.m('P19').undefined += undefined;
                a.m('P20').undefined += undefined;
                a.m('P21').undefined += undefined;
                a.m('P22').undefined += undefined;
                a.m('P23').undefined += undefined;
                a.m('P24').undefined += undefined;
                a.m('P25').undefined += undefined;
                a.m('P26').undefined += undefined;
                a.m('P27').undefined += undefined;
                a.m('P28').undefined += undefined;
                a.m('P29').undefined += undefined;
                a.m('P30').undefined += undefined;
                if (PZ < -158.22) {
                    update.set_gravity(default_gravity);
                    this.section_id += 1
                }
                break;
            case 14:
                if (PZ < -158.58) {
                    speed = default_speed * 1.7;
                    this.section_id += 1
                }
                break;
            case 15:
                a.m('P0').undefined += undefined;
                a.m('P1').undefined += undefined;
                a.m('P2').undefined += undefined;
                a.m('P3').undefined += undefined;
                a.m('P4').undefined += undefined;
                a.m('P5').undefined += undefined;
                a.m('P6').undefined += undefined;
                a.m('P7').undefined += undefined;
                a.m('P8').undefined += undefined;
                a.m('P9').undefined += undefined;
                a.m('P10').undefined += undefined;
                a.m('P11').undefined += undefined;
                a.m('P12').undefined += undefined;
                a.m('P13').undefined += undefined;
                a.m('P14').undefined += undefined;
                a.m('P15').undefined += undefined;
                a.m('P16').undefined += undefined;
                a.m('P17').undefined += undefined;
                a.m('P18').undefined += undefined;
                a.m('P19').undefined += undefined;
                a.m('P20').undefined += undefined;
                a.m('P21').undefined += undefined;
                a.m('P22').undefined += undefined;
                a.m('P23').undefined += undefined;
                a.m('P24').undefined += undefined;
                a.m('P25').undefined += undefined;
                a.m('P26').undefined += undefined;
                a.m('P27').undefined += undefined;
                a.m('P28').undefined += undefined;
                a.m('P29').undefined += undefined;
                a.m('P30').undefined += undefined;
                if (PZ < -224.4) {
                    speed = default_speed;
                    this.section_id += 1
                }
                break;
            case 16:
                if (PZ < -239) {
                    steer = default_steer * -1.0;
                    speed = default_speed * 0.6;
                    this.section_id += 1
                }
                break;
            case 17:
                a.changePosition('C0', 'x', -0.0299);
                a.changePosition('C1', 'x', -0.03);
                a.changePosition('C2', 'x', -0.030100000000000002);
                a.changePosition('C3', 'x', 0.0299);
                a.changePosition('C4', 'x', 0.03);
                if (PZ < -277.22) {
                    steer = default_steer;
                    speed = default_speed;
                    this.section_id += 1
                }
                break;
            case 18:
                if (PZ < -290.66) {
                    update.set_gravity(default_gravity * -0.3);
                    this.section_id += 1
                }
                break;
            case 19:
                a.m('P0').undefined += undefined;
                a.m('P1').undefined += undefined;
                a.m('P2').undefined += undefined;
                a.m('P3').undefined += undefined;
                a.m('P4').undefined += undefined;
                a.m('P5').undefined += undefined;
                a.m('P6').undefined += undefined;
                a.m('P7').undefined += undefined;
                a.m('P8').undefined += undefined;
                a.m('P9').undefined += undefined;
                a.m('P10').undefined += undefined;
                a.m('P11').undefined += undefined;
                a.m('P12').undefined += undefined;
                a.m('P13').undefined += undefined;
                a.m('P14').undefined += undefined;
                a.m('P15').undefined += undefined;
                a.m('P16').undefined += undefined;
                a.m('P17').undefined += undefined;
                a.m('P18').undefined += undefined;
                a.m('P19').undefined += undefined;
                a.m('P20').undefined += undefined;
                a.m('P21').undefined += undefined;
                a.m('P22').undefined += undefined;
                a.m('P23').undefined += undefined;
                a.m('P24').undefined += undefined;
                a.m('P25').undefined += undefined;
                a.m('P26').undefined += undefined;
                a.m('P27').undefined += undefined;
                a.m('P28').undefined += undefined;
                a.m('P29').undefined += undefined;
                a.m('P30').undefined += undefined;
                if (PZ < -300.32) {
                    update.set_gravity(default_gravity);
                    this.section_id += 1
                }
                break;
            case 20:
                if (PZ < -300.68) {
                    update.set_gravity(default_gravity * -0.3);
                    speed = default_speed * -0.4;
                    this.section_id += 1
                }
                break;
            case 21:
                a.m('P0').undefined += undefined;
                a.m('P1').undefined += undefined;
                a.m('P2').undefined += undefined;
                a.m('P3').undefined += undefined;
                a.m('P4').undefined += undefined;
                a.m('P5').undefined += undefined;
                a.m('P6').undefined += undefined;
                a.m('P7').undefined += undefined;
                a.m('P8').undefined += undefined;
                a.m('P9').undefined += undefined;
                a.m('P10').undefined += undefined;
                a.m('P11').undefined += undefined;
                a.m('P12').undefined += undefined;
                a.m('P13').undefined += undefined;
                a.m('P14').undefined += undefined;
                a.m('P15').undefined += undefined;
                a.m('P16').undefined += undefined;
                a.m('P17').undefined += undefined;
                a.m('P18').undefined += undefined;
                a.m('P19').undefined += undefined;
                a.m('P20').undefined += undefined;
                a.m('P21').undefined += undefined;
                a.m('P22').undefined += undefined;
                a.m('P23').undefined += undefined;
                a.m('P24').undefined += undefined;
                a.m('P25').undefined += undefined;
                a.m('P26').undefined += undefined;
                a.m('P27').undefined += undefined;
                a.m('P28').undefined += undefined;
                a.m('P29').undefined += undefined;
                a.m('P30').undefined += undefined;
                if (PZ < -308.04) {
                    update.set_gravity(default_gravity);
                    speed = default_speed;
                    this.section_id += 1
                }
                break;
        }
    },
    reset: function() {
        this.section_id = 0;
        a.m('P0').rotation.x = 0;
        a.m('P0').rotation.y = 0;
        a.m('P0').rotation.z = -1.57;
        a.m('P0').position.x = -1;
        a.m('P0').position.y = 1;
        a.m('P0').position.z = -4.5;
		a.ogReset('P0');
        a.m('P0').scaling.x = 2;
        a.m('P0').scaling.y = 0.4;
        a.m('P0').scaling.z = 11;
        a.m('P1').rotation.x = 0;
        a.m('P1').rotation.y = 0;
        a.m('P1').rotation.z = 0;
        a.m('P1').position.x = 0;
        a.m('P1').position.y = -5;
        a.m('P1').position.z = -20.16;
		a.ogReset('P1');
        a.m('P1').scaling.x = 6;
        a.m('P1').scaling.y = 0.4;
        a.m('P1').scaling.z = 10;
        a.m('P2').rotation.x = 0;
        a.m('P2').rotation.y = -0.79;
        a.m('P2').rotation.z = 0;
        a.m('P2').position.x = 2.61;
        a.m('P2').position.y = -5.1;
        a.m('P2').position.z = -26.38;
		a.ogReset('P2');
        a.m('P2').scaling.x = 6;
        a.m('P2').scaling.y = 0.4;
        a.m('P2').scaling.z = 10;
        a.m('P3').rotation.x = 0;
        a.m('P3').rotation.y = -1.57;
        a.m('P3').rotation.z = 0;
        a.m('P3').position.x = 9.05;
        a.m('P3').position.y = -5.2;
        a.m('P3').position.z = -28.93;
		a.ogReset('P3');
        a.m('P3').scaling.x = 6;
        a.m('P3').scaling.y = 0.4;
        a.m('P3').scaling.z = 10;
        a.m('P4').rotation.x = 0;
        a.m('P4').rotation.y = -3.93;
        a.m('P4').rotation.z = 0;
        a.m('P4').position.x = 15.35;
        a.m('P4').position.y = -5.5;
        a.m('P4').position.z = -13.88;
		a.ogReset('P4');
        a.m('P4').scaling.x = 6;
        a.m('P4').scaling.y = 0.4;
        a.m('P4').scaling.z = 10;
        a.m('P5').rotation.x = 0;
        a.m('P5').rotation.y = -3.14;
        a.m('P5').rotation.z = 0;
        a.m('P5').position.x = -15.86;
        a.m('P5').position.y = -5.8;
        a.m('P5').position.z = -24.28;
		a.ogReset('P5');
        a.m('P5').scaling.x = 6;
        a.m('P5').scaling.y = 0.4;
        a.m('P5').scaling.z = 18;
        a.m('P6').rotation.x = 0;
        a.m('P6').rotation.y = -2.36;
        a.m('P6').rotation.z = 0;
        a.m('P6').position.x = 15.26;
        a.m('P6').position.y = -5.3;
        a.m('P6').position.z = -26.33;
		a.ogReset('P6');
        a.m('P6').scaling.x = 6;
        a.m('P6').scaling.y = 0.4;
        a.m('P6').scaling.z = 10;
        a.m('P7').rotation.x = 0;
        a.m('P7').rotation.y = -1.57;
        a.m('P7').rotation.z = 0;
        a.m('P7').position.x = 1;
        a.m('P7').position.y = -5.6;
        a.m('P7').position.z = -10.33;
		a.ogReset('P7');
        a.m('P7').scaling.x = 4.2;
        a.m('P7').scaling.y = 0.4;
        a.m('P7').scaling.z = 26;
        a.m('P8').rotation.x = 0;
        a.m('P8').rotation.y = -2.36;
        a.m('P8').rotation.z = 0;
        a.m('P8').position.x = -13.63;
        a.m('P8').position.y = -5.7;
        a.m('P8').position.z = -13.54;
		a.ogReset('P8');
        a.m('P8').scaling.x = 5;
        a.m('P8').scaling.y = 0.4;
        a.m('P8').scaling.z = 10;
        a.m('P9').rotation.x = 0;
        a.m('P9').rotation.y = 0;
        a.m('P9').rotation.z = 0;
        a.m('P9').position.x = -11.9;
        a.m('P9').position.y = -7.78;
        a.m('P9').position.z = -145.5;
		a.ogReset('P9');
        a.m('P9').scaling.x = 4;
        a.m('P9').scaling.y = 0.4;
        a.m('P9').scaling.z = 18;
        a.m('P10').rotation.x = 0;
        a.m('P10').rotation.y = 0;
        a.m('P10').rotation.z = 0;
        a.m('P10').position.x = 0;
        a.m('P10').position.y = 0;
        a.m('P10').position.z = -4.5;
		a.ogReset('P10');
        a.m('P10').scaling.x = 2;
        a.m('P10').scaling.y = 0.4;
        a.m('P10').scaling.z = 11;
        a.m('P11').rotation.x = 0;
        a.m('P11').rotation.y = -3.14;
        a.m('P11').rotation.z = 0;
        a.m('P11').position.x = 17.83;
        a.m('P11').position.y = -5.4;
        a.m('P11').position.z = -20.08;
		a.ogReset('P11');
        a.m('P11').scaling.x = 6;
        a.m('P11').scaling.y = 0.4;
        a.m('P11').scaling.z = 10;
        a.m('P12').rotation.x = -0.35;
        a.m('P12').rotation.y = -3.14;
        a.m('P12').rotation.z = 0;
        a.m('P12').position.x = -15.86;
        a.m('P12').position.y = -4.72;
        a.m('P12').position.z = -36.49;
		a.ogReset('P12');
        a.m('P12').scaling.x = 4;
        a.m('P12').scaling.y = 0.4;
        a.m('P12').scaling.z = 7;
        a.m('P13').rotation.x = 0.35;
        a.m('P13').rotation.y = 0;
        a.m('P13').rotation.z = 0;
        a.m('P13').position.x = -11.9;
        a.m('P13').position.y = -6.01;
        a.m('P13').position.z = -232.76;
		a.ogReset('P13');
        a.m('P13').scaling.x = 4;
        a.m('P13').scaling.y = 0.4;
        a.m('P13').scaling.z = 14;
        a.m('P14').rotation.x = 0;
        a.m('P14').rotation.y = -3.14;
        a.m('P14').rotation.z = 0;
        a.m('P14').position.x = -15.76;
        a.m('P14').position.y = -5.8;
        a.m('P14').position.z = -67.41;
		a.ogReset('P14');
        a.m('P14').scaling.x = 6;
        a.m('P14').scaling.y = 0.4;
        a.m('P14').scaling.z = 14;
        a.m('P15').rotation.x = 0;
        a.m('P15').rotation.y = 0;
        a.m('P15').rotation.z = 0;
        a.m('P15').position.x = -14.02;
        a.m('P15').position.y = -0.23;
        a.m('P15').position.z = -117.26;
		a.ogReset('P15');
        a.m('P15').scaling.x = 6;
        a.m('P15').scaling.y = 0.4;
        a.m('P15').scaling.z = 10;
        a.m('P16').rotation.x = 0;
        a.m('P16').rotation.y = -3.14;
        a.m('P16').rotation.z = 0;
        a.m('P16').position.x = -11.73;
        a.m('P16').position.y = -5.85;
        a.m('P16').position.z = -84.51;
		a.ogReset('P16');
        a.m('P16').scaling.x = 4;
        a.m('P16').scaling.y = 0.4;
        a.m('P16').scaling.z = 7;
        a.m('P17').rotation.x = 0.44;
        a.m('P17').rotation.y = 0;
        a.m('P17').rotation.z = 0;
        a.m('P17').position.x = -11.88;
        a.m('P17').position.y = -3.2;
        a.m('P17').position.z = -296.56;
		a.ogReset('P17');
        a.m('P17').scaling.x = 4;
        a.m('P17').scaling.y = 0.4;
        a.m('P17').scaling.z = 4;
        a.m('P18').rotation.x = 0.87;
        a.m('P18').rotation.y = 0;
        a.m('P18').rotation.z = 0;
        a.m('P18').position.x = -11.88;
        a.m('P18').position.y = -0.94;
        a.m('P18').position.z = -299.63;
		a.ogReset('P18');
        a.m('P18').scaling.x = 4;
        a.m('P18').scaling.y = 0.4;
        a.m('P18').scaling.z = 4;
        a.m('P19').rotation.x = 1.31;
        a.m('P19').rotation.y = 0;
        a.m('P19').rotation.z = 0;
        a.m('P19').position.x = -11.88;
        a.m('P19').position.y = 2.42;
        a.m('P19').position.z = -301.49;
		a.ogReset('P19');
        a.m('P19').scaling.x = 4;
        a.m('P19').scaling.y = 0.4;
        a.m('P19').scaling.z = 4;
        a.m('P20').rotation.x = 1.75;
        a.m('P20').rotation.y = 0;
        a.m('P20').rotation.z = 0;
        a.m('P20').position.x = -11.88;
        a.m('P20').position.y = 6.28;
        a.m('P20').position.z = -301.57;
		a.ogReset('P20');
        a.m('P20').scaling.x = 4;
        a.m('P20').scaling.y = 0.4;
        a.m('P20').scaling.z = 4;
        a.m('P21').rotation.x = 0;
        a.m('P21').rotation.y = 0;
        a.m('P21').rotation.z = 0;
        a.m('P21').position.x = -11.88;
        a.m('P21').position.y = 8.37;
        a.m('P21').position.z = -294.84;
		a.ogReset('P21');
        a.m('P21').scaling.x = 4;
        a.m('P21').scaling.y = 0.4;
        a.m('P21').scaling.z = 12.94;
        a.m('P22').rotation.x = 0;
        a.m('P22').rotation.y = 0;
        a.m('P22').rotation.z = 0;
        a.m('P22').position.x = -9.26;
        a.m('P22').position.y = -7.87;
        a.m('P22').position.z = -199.5;
		a.ogReset('P22');
        a.m('P22').scaling.x = 4;
        a.m('P22').scaling.y = 0.4;
        a.m('P22').scaling.z = 18;
        a.m('P23').rotation.x = 0;
        a.m('P23').rotation.y = 0;
        a.m('P23').rotation.z = -1.57;
        a.m('P23').position.x = -10.03;
        a.m('P23').position.y = -6.25;
        a.m('P23').position.z = -145.5;
		a.ogReset('P23');
        a.m('P23').scaling.x = 4;
        a.m('P23').scaling.y = 0.4;
        a.m('P23').scaling.z = 18;
        a.m('P24').rotation.x = 0;
        a.m('P24').rotation.y = 0;
        a.m('P24').rotation.z = 0;
        a.m('P24').position.x = -11.88;
        a.m('P24').position.y = -3.94;
        a.m('P24').position.z = -286.13;
		a.ogReset('P24');
        a.m('P24').scaling.x = 4;
        a.m('P24').scaling.y = 0.4;
        a.m('P24').scaling.z = 18;
        a.m('P25').rotation.x = 0;
        a.m('P25').rotation.y = 0;
        a.m('P25').rotation.z = 0;
        a.m('P25').position.x = -9.26;
        a.m('P25').position.y = -7.82;
        a.m('P25').position.z = -163.5;
		a.ogReset('P25');
        a.m('P25').scaling.x = 4;
        a.m('P25').scaling.y = 0.4;
        a.m('P25').scaling.z = 18;
        a.m('P26').rotation.x = 0;
        a.m('P26').rotation.y = 0;
        a.m('P26').rotation.z = 0;
        a.m('P26').position.x = -11.9;
        a.m('P26').position.y = -7.87;
        a.m('P26').position.z = -181.5;
		a.ogReset('P26');
        a.m('P26').scaling.x = 4;
        a.m('P26').scaling.y = 0.4;
        a.m('P26').scaling.z = 18;
        a.m('P27').rotation.x = 0;
        a.m('P27').rotation.y = 0;
        a.m('P27').rotation.z = 0;
        a.m('P27').position.x = -11.9;
        a.m('P27').position.y = -8.16;
        a.m('P27').position.z = -217.5;
		a.ogReset('P27');
        a.m('P27').scaling.x = 4;
        a.m('P27').scaling.y = 0.4;
        a.m('P27').scaling.z = 18;
        a.m('P28').rotation.x = 0;
        a.m('P28').rotation.y = -3.14;
        a.m('P28').rotation.z = 0;
        a.m('P28').position.x = -11.9;
        a.m('P28').position.y = -3.73;
        a.m('P28').position.z = -258.21;
		a.ogReset('P28');
        a.m('P28').scaling.x = 8;
        a.m('P28').scaling.y = 0.4;
        a.m('P28').scaling.z = 38;
        a.m('P29').rotation.x = 1.57;
        a.m('P29').rotation.y = -1.22;
        a.m('P29').rotation.z = 0;
        a.m('P29').position.x = -13.24;
        a.m('P29').position.y = 7.52;
        a.m('P29').position.z = -291.75;
		a.ogReset('P29');
        a.m('P29').scaling.x = 4;
        a.m('P29').scaling.y = 0.4;
        a.m('P29').scaling.z = 2.04;
        a.m('P30').rotation.x = 1.57;
        a.m('P30').rotation.y = 1.22;
        a.m('P30').rotation.z = 0;
        a.m('P30').position.x = -10.36;
        a.m('P30').position.y = 7.43;
        a.m('P30').position.z = -291.75;
		a.ogReset('P30');
        a.m('P30').scaling.x = 4;
        a.m('P30').scaling.y = 0.4;
        a.m('P30').scaling.z = 2.04;
        a.m('P31').rotation.x = 0;
        a.m('P31').rotation.y = -3.14;
        a.m('P31').rotation.z = 0;
        a.m('P31').position.x = -15.7;
        a.m('P31').position.y = -5.85;
        a.m('P31').position.z = -77.53;
		a.ogReset('P31');
        a.m('P31').scaling.x = 4;
        a.m('P31').scaling.y = 0.4;
        a.m('P31').scaling.z = 7;
        a.m('P32').rotation.x = 0;
        a.m('P32').rotation.y = -3.14;
        a.m('P32').rotation.z = 0;
        a.m('P32').position.x = -11.63;
        a.m('P32').position.y = -5.9;
        a.m('P32').position.z = -94.99;
		a.ogReset('P32');
        a.m('P32').scaling.x = 6;
        a.m('P32').scaling.y = 0.4;
        a.m('P32').scaling.z = 14;
        a.m('P33').rotation.x = -0.23;
        a.m('P33').rotation.y = 0;
        a.m('P33').rotation.z = 0;
        a.m('P33').position.x = -14.21;
        a.m('P33').position.y = -3.45;
        a.m('P33').position.z = -134.89;
		a.ogReset('P33');
        a.m('P33').scaling.x = 4;
        a.m('P33').scaling.y = 0.4;
        a.m('P33').scaling.z = 26;
        a.m('C0').rotation.x = 0;
        a.m('C0').rotation.y = 0;
        a.m('C0').rotation.z = 0;
        a.m('C0').position.x = -8.85;
        a.m('C0').position.y = -3.14;
        a.m('C0').position.z = -273.84;
		a.ogReset('C0');
        a.m('C0').scaling.x = 2;
        a.m('C0').scaling.y = 2;
        a.m('C0').scaling.z = 2;
        a.m('C1').rotation.x = 0;
        a.m('C1').rotation.y = 0;
        a.m('C1').rotation.z = 0;
        a.m('C1').position.x = -8.85;
        a.m('C1').position.y = -3.14;
        a.m('C1').position.z = -263.84;
		a.ogReset('C1');
        a.m('C1').scaling.x = 2;
        a.m('C1').scaling.y = 2;
        a.m('C1').scaling.z = 2;
        a.m('C2').rotation.x = 0;
        a.m('C2').rotation.y = 0;
        a.m('C2').rotation.z = 0;
        a.m('C2').position.x = -8.66;
        a.m('C2').position.y = -3.08;
        a.m('C2').position.z = -254;
		a.ogReset('C2');
        a.m('C2').scaling.x = 2;
        a.m('C2').scaling.y = 2;
        a.m('C2').scaling.z = 2;
        a.m('C3').rotation.x = 0;
        a.m('C3').rotation.y = 0;
        a.m('C3').rotation.z = 0;
        a.m('C3').position.x = -15.1;
        a.m('C3').position.y = -3.14;
        a.m('C3').position.z = -268.84;
		a.ogReset('C3');
        a.m('C3').scaling.x = 2;
        a.m('C3').scaling.y = 2;
        a.m('C3').scaling.z = 2;
        a.m('C4').rotation.x = 0;
        a.m('C4').rotation.y = 0;
        a.m('C4').rotation.z = 0;
        a.m('C4').position.x = -15.09;
        a.m('C4').position.y = -3.14;
        a.m('C4').position.z = -258.84;
		a.ogReset('C4');
        a.m('C4').scaling.x = 2;
        a.m('C4').scaling.y = 2;
        a.m('C4').scaling.z = 2;
    },
    physics_update: function() {},
    render_update: function() {}
}