var map = {
    title: "Trek",
    song: "env2",
    maker: "Kazil",
    spawn: [0, 0.5, 0],
    init: function() {
        a.c([18.32, 18.78, -73.38]);
        a.c([20.66, 18.78, -69.6]);
        a.c([15.96, 18.78, -69.65]);
        a.p([0, -0.1, -2], [0, 0, 0], [2.5, 0.4, 5.5]);
        a.p([-1.55, -0.08, -11.27], [0.79, 0, 0], [2.5, 0.4, 5.5]);
        a.p([0, -0.1, -7.55], [0, 0, 0], [2.5, 0.4, 5.5]);
        a.p([-5.49, -0.08, -15.2], [0.79, 0, 0], [2.5, 0.4, 5.5]);
        a.p([-9.13, 1.23, -18.85], [0.79, 0.52, 0], [2.5, 0.4, 5.5]);
        a.p([-11.45, 2.57, -21.18], [0.79, 0, 0], [2.5, 0.4, 2]);
        a.p([-11.42, 2.61, -28.45], [-0.35, 0, 0], [2.8, 0.4, 5.5]);
        a.p([-11.77, 2.59, -23.87], [0.12, 0, 0], [3.2, 0.4, 5.5]);
        a.p([-8.37, 5.29, -39.5], [0, 0, 0], [2.96, 0.4, 5.5]);
        a.p([18.26, 1.78, -55.59], [0, 0, 0], [2.82, 0.48, 5.16]);
        a.p([-4.85, 12.38, -71.35], [0, 0, 0], [2.5, 0.4, 5.5]);
        a.p([-8.53, 5.23, -36.32], [-0.35, 0, 0], [2.8, 0.4, 2]);
        a.p([-9.64, 3.87, -33.24], [-0.35, 0.52, 0], [2.8, 0.4, 5.5]);
        a.p([-7.01, 5.29, -49.07], [0, 0, 0], [2.96, 0.4, 5.5]);
        a.p([-4.85, 13.81, -76.37], [0, 0.52, 0], [2.5, 0.4, 5.5]);
        a.p([-4.84, 15.16, -79.09], [0, 0, 0], [2.5, 0.4, 1]);
        a.p([-3.92, 15.19, -81.66], [-0.35, 0, 0], [2.7, 0.4, 5.5]);
        a.p([-1.28, 15.26, -85.38], [-0.87, 0, 0], [2.7, 0.4, 5.5]);
        a.p([2.68, 15.31, -86.79], [-1.57, 0, 0], [2.7, 0.4, 5.5]);
        a.p([18.26, 18.11, -79.29], [-3.14, 0, 0], [2.8, 0.4, 5.5]);
        a.p([16.86, 18.06, -83.2], [-2.44, 0, 0], [2.8, 0.4, 5.5]);
        a.p([13.13, 17.99, -85.85], [-1.92, 0, 0], [2.8, 0.4, 5.5]);
        a.p([10.54, 17.95, -86.77], [-1.57, 0, 0], [2.7, 0.4, 1]);
        a.p([7.75, 16.6, -86.78], [-1.57, 0.52, 0], [2.7, 0.4, 5.5]);
        a.p([18.26, 18.11, -71.96], [-3.14, 0, 0], [6.82, 0.4, 8.86]);
        a.p([18.26, 3.09, -50.79], [0, -0.52, 0], [2.82, 0.48, 5.16]);
        a.p([13.59, 3.05, -39.52], [-0.79, 0.52, 0], [2.82, 0.48, 5.16]);
        a.p([18.26, 4.26, -46.09], [0, 0, 0], [2.82, 0.48, 5.16]);
        a.p([16.84, 4.3, -42.78], [-0.79, 0, 0], [2.82, 0.48, 5.16]);
        a.p([10.28, 1.83, -36.27], [-0.79, 0, 0], [2.82, 0.48, 5.16]);
        a.p([6.61, 1.83, -32.6], [-0.79, 0, 0], [2.82, 0.48, 5.16]);
        a.p([-8.38, 5.29, -44.29], [0, 0, 0], [2.96, 0.4, 4]);
        a.p([-7.01, 5.29, -54.64], [0, 0, 0], [2.96, 0.4, 5.5]);
        a.e([5.66, 2.52, -31.63]);
    },
    post: function() {
        a.u('C0');
        a.u('C1');
        a.u('C2');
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
    },
    section_id: 0,
    section_update: function() {
        let PZ = player.position.z;
        switch (this.section_id) {
            case 0:
                if (PZ < -1.2100000000000009) {
                    speed = default_speed * 0.75;
                    update.set_gravity(default_gravity * 15.0);
                    steer = default_steer * 1.1;
                    this.section_id += 1
                }
                break;
            case 1:
                if (PZ < -41.87) {
                    speed = default_speed;
                    update.set_gravity(default_gravity);
                    steer = default_steer;
                    this.section_id += 1
                }
                break;
            case 2:
                if (PZ < -41.980000000000004) {
                    speed = default_speed * 0.75;
                    this.section_id += 1
                }
                break;
            case 3:
                a.changePosition('P31', 'x', 0.05);
                if (PZ < -52) {
                    speed = default_speed;
                    this.section_id += 1
                }
                break;
            case 4:
                if (PZ < -52.12) {
                    speed = default_speed * 0.8;
                    this.section_id += 1
                }
                break;
            case 5:
                a.changePosition('P32', 'y', 0.1);
                a.changePosition('P32', 'z', -0.15000000000000002);
                a.changePosition('P32', 'x', 0.03);
                if (PZ < -68.24) {
                    speed = default_speed;
                    this.section_id += 1
                }
                break;
            case 6:
                if (PZ < -68.37) {
                    speed = default_speed * 0.75;
                    steer = default_steer * 1.101;
                    this.section_id += 1
                }
                break;
            case 7:
                if (PZ < -78.85) {
                    speed = default_speed;
                    steer = default_steer;
                    this.section_id += 1
                }
                break;
            case 8:
                if (PZ < -78.91) {
                    speed = default_speed * 0.75;
                    steer = default_steer * 1.203;
                    update.set_gravity(default_gravity * 0.5);
                    this.section_id += 1
                }
                break;
            case 9:
                if (PZ < -97.15) {
                    speed = default_speed;
                    steer = default_steer;
                    update.set_gravity(default_gravity);
                    this.section_id += 1
                }
                break;
        }
    },
    reset: function() {
        this.section_id = 0;
        a.m('C0').rotation.x = 0;
        a.m('C0').rotation.y = 0;
        a.m('C0').rotation.z = 0;
        a.m('C0').position.x = 18.32;
        a.m('C0').position.y = 18.78;
        a.m('C0').position.z = -73.38;
		a.ogReset('C0');
        a.m('C0').scaling.x = 2;
        a.m('C0').scaling.y = 2;
        a.m('C0').scaling.z = 2;
        a.m('C1').rotation.x = 0;
        a.m('C1').rotation.y = 0;
        a.m('C1').rotation.z = 0;
        a.m('C1').position.x = 20.66;
        a.m('C1').position.y = 18.78;
        a.m('C1').position.z = -69.6;
		a.ogReset('C1');
        a.m('C1').scaling.x = 2;
        a.m('C1').scaling.y = 2;
        a.m('C1').scaling.z = 2;
        a.m('C2').rotation.x = 0;
        a.m('C2').rotation.y = 0;
        a.m('C2').rotation.z = 0;
        a.m('C2').position.x = 15.96;
        a.m('C2').position.y = 18.78;
        a.m('C2').position.z = -69.65;
		a.ogReset('C2');
        a.m('C2').scaling.x = 2;
        a.m('C2').scaling.y = 2;
        a.m('C2').scaling.z = 2;
        a.m('P0').rotation.x = 0;
        a.m('P0').rotation.y = 0;
        a.m('P0').rotation.z = 0;
        a.m('P0').position.x = 0;
        a.m('P0').position.y = -0.1;
        a.m('P0').position.z = -2;
		a.ogReset('P0');
        a.m('P0').scaling.x = 2.5;
        a.m('P0').scaling.y = 0.4;
        a.m('P0').scaling.z = 5.5;
        a.m('P1').rotation.x = 0;
        a.m('P1').rotation.y = 0.79;
        a.m('P1').rotation.z = 0;
        a.m('P1').position.x = -1.55;
        a.m('P1').position.y = -0.08;
        a.m('P1').position.z = -11.27;
		a.ogReset('P1');
        a.m('P1').scaling.x = 2.5;
        a.m('P1').scaling.y = 0.4;
        a.m('P1').scaling.z = 5.5;
        a.m('P2').rotation.x = 0;
        a.m('P2').rotation.y = 0;
        a.m('P2').rotation.z = 0;
        a.m('P2').position.x = 0;
        a.m('P2').position.y = -0.1;
        a.m('P2').position.z = -7.55;
		a.ogReset('P2');
        a.m('P2').scaling.x = 2.5;
        a.m('P2').scaling.y = 0.4;
        a.m('P2').scaling.z = 5.5;
        a.m('P3').rotation.x = 0;
        a.m('P3').rotation.y = 0.79;
        a.m('P3').rotation.z = 0;
        a.m('P3').position.x = -5.49;
        a.m('P3').position.y = -0.08;
        a.m('P3').position.z = -15.2;
		a.ogReset('P3');
        a.m('P3').scaling.x = 2.5;
        a.m('P3').scaling.y = 0.4;
        a.m('P3').scaling.z = 5.5;
        a.m('P4').rotation.x = 0.52;
        a.m('P4').rotation.y = 0.79;
        a.m('P4').rotation.z = 0;
        a.m('P4').position.x = -9.13;
        a.m('P4').position.y = 1.23;
        a.m('P4').position.z = -18.85;
		a.ogReset('P4');
        a.m('P4').scaling.x = 2.5;
        a.m('P4').scaling.y = 0.4;
        a.m('P4').scaling.z = 5.5;
        a.m('P5').rotation.x = 0;
        a.m('P5').rotation.y = 0.79;
        a.m('P5').rotation.z = 0;
        a.m('P5').position.x = -11.45;
        a.m('P5').position.y = 2.57;
        a.m('P5').position.z = -21.18;
		a.ogReset('P5');
        a.m('P5').scaling.x = 2.5;
        a.m('P5').scaling.y = 0.4;
        a.m('P5').scaling.z = 2;
        a.m('P6').rotation.x = 0;
        a.m('P6').rotation.y = -0.35;
        a.m('P6').rotation.z = 0;
        a.m('P6').position.x = -11.42;
        a.m('P6').position.y = 2.61;
        a.m('P6').position.z = -28.45;
		a.ogReset('P6');
        a.m('P6').scaling.x = 2.8;
        a.m('P6').scaling.y = 0.4;
        a.m('P6').scaling.z = 5.5;
        a.m('P7').rotation.x = 0;
        a.m('P7').rotation.y = 0.12;
        a.m('P7').rotation.z = 0;
        a.m('P7').position.x = -11.77;
        a.m('P7').position.y = 2.59;
        a.m('P7').position.z = -23.87;
		a.ogReset('P7');
        a.m('P7').scaling.x = 3.2;
        a.m('P7').scaling.y = 0.4;
        a.m('P7').scaling.z = 5.5;
        a.m('P8').rotation.x = 0;
        a.m('P8').rotation.y = 0;
        a.m('P8').rotation.z = 0;
        a.m('P8').position.x = -8.37;
        a.m('P8').position.y = 5.29;
        a.m('P8').position.z = -39.5;
		a.ogReset('P8');
        a.m('P8').scaling.x = 2.96;
        a.m('P8').scaling.y = 0.4;
        a.m('P8').scaling.z = 5.5;
        a.m('P9').rotation.x = 0;
        a.m('P9').rotation.y = 0;
        a.m('P9').rotation.z = 0;
        a.m('P9').position.x = 18.26;
        a.m('P9').position.y = 1.78;
        a.m('P9').position.z = -55.59;
		a.ogReset('P9');
        a.m('P9').scaling.x = 2.82;
        a.m('P9').scaling.y = 0.48;
        a.m('P9').scaling.z = 5.16;
        a.m('P10').rotation.x = 0;
        a.m('P10').rotation.y = 0;
        a.m('P10').rotation.z = 0;
        a.m('P10').position.x = -4.85;
        a.m('P10').position.y = 12.38;
        a.m('P10').position.z = -71.35;
		a.ogReset('P10');
        a.m('P10').scaling.x = 2.5;
        a.m('P10').scaling.y = 0.4;
        a.m('P10').scaling.z = 5.5;
        a.m('P11').rotation.x = 0;
        a.m('P11').rotation.y = -0.35;
        a.m('P11').rotation.z = 0;
        a.m('P11').position.x = -8.53;
        a.m('P11').position.y = 5.23;
        a.m('P11').position.z = -36.32;
		a.ogReset('P11');
        a.m('P11').scaling.x = 2.8;
        a.m('P11').scaling.y = 0.4;
        a.m('P11').scaling.z = 2;
        a.m('P12').rotation.x = 0.52;
        a.m('P12').rotation.y = -0.35;
        a.m('P12').rotation.z = 0;
        a.m('P12').position.x = -9.64;
        a.m('P12').position.y = 3.87;
        a.m('P12').position.z = -33.24;
		a.ogReset('P12');
        a.m('P12').scaling.x = 2.8;
        a.m('P12').scaling.y = 0.4;
        a.m('P12').scaling.z = 5.5;
        a.m('P13').rotation.x = 0;
        a.m('P13').rotation.y = 0;
        a.m('P13').rotation.z = 0;
        a.m('P13').position.x = -7.01;
        a.m('P13').position.y = 5.29;
        a.m('P13').position.z = -49.07;
		a.ogReset('P13');
        a.m('P13').scaling.x = 2.96;
        a.m('P13').scaling.y = 0.4;
        a.m('P13').scaling.z = 5.5;
        a.m('P14').rotation.x = 0.52;
        a.m('P14').rotation.y = 0;
        a.m('P14').rotation.z = 0;
        a.m('P14').position.x = -4.85;
        a.m('P14').position.y = 13.81;
        a.m('P14').position.z = -76.37;
		a.ogReset('P14');
        a.m('P14').scaling.x = 2.5;
        a.m('P14').scaling.y = 0.4;
        a.m('P14').scaling.z = 5.5;
        a.m('P15').rotation.x = 0;
        a.m('P15').rotation.y = 0;
        a.m('P15').rotation.z = 0;
        a.m('P15').position.x = -4.84;
        a.m('P15').position.y = 15.16;
        a.m('P15').position.z = -79.09;
		a.ogReset('P15');
        a.m('P15').scaling.x = 2.5;
        a.m('P15').scaling.y = 0.4;
        a.m('P15').scaling.z = 1;
        a.m('P16').rotation.x = 0;
        a.m('P16').rotation.y = -0.35;
        a.m('P16').rotation.z = 0;
        a.m('P16').position.x = -3.92;
        a.m('P16').position.y = 15.19;
        a.m('P16').position.z = -81.66;
		a.ogReset('P16');
        a.m('P16').scaling.x = 2.7;
        a.m('P16').scaling.y = 0.4;
        a.m('P16').scaling.z = 5.5;
        a.m('P17').rotation.x = 0;
        a.m('P17').rotation.y = -0.87;
        a.m('P17').rotation.z = 0;
        a.m('P17').position.x = -1.28;
        a.m('P17').position.y = 15.26;
        a.m('P17').position.z = -85.38;
		a.ogReset('P17');
        a.m('P17').scaling.x = 2.7;
        a.m('P17').scaling.y = 0.4;
        a.m('P17').scaling.z = 5.5;
        a.m('P18').rotation.x = 0;
        a.m('P18').rotation.y = -1.57;
        a.m('P18').rotation.z = 0;
        a.m('P18').position.x = 2.68;
        a.m('P18').position.y = 15.31;
        a.m('P18').position.z = -86.79;
		a.ogReset('P18');
        a.m('P18').scaling.x = 2.7;
        a.m('P18').scaling.y = 0.4;
        a.m('P18').scaling.z = 5.5;
        a.m('P19').rotation.x = 0;
        a.m('P19').rotation.y = -3.14;
        a.m('P19').rotation.z = 0;
        a.m('P19').position.x = 18.26;
        a.m('P19').position.y = 18.11;
        a.m('P19').position.z = -79.29;
		a.ogReset('P19');
        a.m('P19').scaling.x = 2.8;
        a.m('P19').scaling.y = 0.4;
        a.m('P19').scaling.z = 5.5;
        a.m('P20').rotation.x = 0;
        a.m('P20').rotation.y = -2.44;
        a.m('P20').rotation.z = 0;
        a.m('P20').position.x = 16.86;
        a.m('P20').position.y = 18.06;
        a.m('P20').position.z = -83.2;
		a.ogReset('P20');
        a.m('P20').scaling.x = 2.8;
        a.m('P20').scaling.y = 0.4;
        a.m('P20').scaling.z = 5.5;
        a.m('P21').rotation.x = 0;
        a.m('P21').rotation.y = -1.92;
        a.m('P21').rotation.z = 0;
        a.m('P21').position.x = 13.13;
        a.m('P21').position.y = 17.99;
        a.m('P21').position.z = -85.85;
		a.ogReset('P21');
        a.m('P21').scaling.x = 2.8;
        a.m('P21').scaling.y = 0.4;
        a.m('P21').scaling.z = 5.5;
        a.m('P22').rotation.x = 0;
        a.m('P22').rotation.y = -1.57;
        a.m('P22').rotation.z = 0;
        a.m('P22').position.x = 10.54;
        a.m('P22').position.y = 17.95;
        a.m('P22').position.z = -86.77;
		a.ogReset('P22');
        a.m('P22').scaling.x = 2.7;
        a.m('P22').scaling.y = 0.4;
        a.m('P22').scaling.z = 1;
        a.m('P23').rotation.x = 0.52;
        a.m('P23').rotation.y = -1.57;
        a.m('P23').rotation.z = 0;
        a.m('P23').position.x = 7.75;
        a.m('P23').position.y = 16.6;
        a.m('P23').position.z = -86.78;
		a.ogReset('P23');
        a.m('P23').scaling.x = 2.7;
        a.m('P23').scaling.y = 0.4;
        a.m('P23').scaling.z = 5.5;
        a.m('P24').rotation.x = 0;
        a.m('P24').rotation.y = -3.14;
        a.m('P24').rotation.z = 0;
        a.m('P24').position.x = 18.26;
        a.m('P24').position.y = 18.11;
        a.m('P24').position.z = -71.96;
		a.ogReset('P24');
        a.m('P24').scaling.x = 6.82;
        a.m('P24').scaling.y = 0.4;
        a.m('P24').scaling.z = 8.86;
        a.m('P25').rotation.x = -0.52;
        a.m('P25').rotation.y = 0;
        a.m('P25').rotation.z = 0;
        a.m('P25').position.x = 18.26;
        a.m('P25').position.y = 3.09;
        a.m('P25').position.z = -50.79;
		a.ogReset('P25');
        a.m('P25').scaling.x = 2.82;
        a.m('P25').scaling.y = 0.48;
        a.m('P25').scaling.z = 5.16;
        a.m('P26').rotation.x = 0.52;
        a.m('P26').rotation.y = -0.79;
        a.m('P26').rotation.z = 0;
        a.m('P26').position.x = 13.59;
        a.m('P26').position.y = 3.05;
        a.m('P26').position.z = -39.52;
		a.ogReset('P26');
        a.m('P26').scaling.x = 2.82;
        a.m('P26').scaling.y = 0.48;
        a.m('P26').scaling.z = 5.16;
        a.m('P27').rotation.x = 0;
        a.m('P27').rotation.y = 0;
        a.m('P27').rotation.z = 0;
        a.m('P27').position.x = 18.26;
        a.m('P27').position.y = 4.26;
        a.m('P27').position.z = -46.09;
		a.ogReset('P27');
        a.m('P27').scaling.x = 2.82;
        a.m('P27').scaling.y = 0.48;
        a.m('P27').scaling.z = 5.16;
        a.m('P28').rotation.x = 0;
        a.m('P28').rotation.y = -0.79;
        a.m('P28').rotation.z = 0;
        a.m('P28').position.x = 16.84;
        a.m('P28').position.y = 4.3;
        a.m('P28').position.z = -42.78;
		a.ogReset('P28');
        a.m('P28').scaling.x = 2.82;
        a.m('P28').scaling.y = 0.48;
        a.m('P28').scaling.z = 5.16;
        a.m('P29').rotation.x = 0;
        a.m('P29').rotation.y = -0.79;
        a.m('P29').rotation.z = 0;
        a.m('P29').position.x = 10.28;
        a.m('P29').position.y = 1.83;
        a.m('P29').position.z = -36.27;
		a.ogReset('P29');
        a.m('P29').scaling.x = 2.82;
        a.m('P29').scaling.y = 0.48;
        a.m('P29').scaling.z = 5.16;
        a.m('P30').rotation.x = 0;
        a.m('P30').rotation.y = -0.79;
        a.m('P30').rotation.z = 0;
        a.m('P30').position.x = 6.61;
        a.m('P30').position.y = 1.83;
        a.m('P30').position.z = -32.6;
		a.ogReset('P30');
        a.m('P30').scaling.x = 2.82;
        a.m('P30').scaling.y = 0.48;
        a.m('P30').scaling.z = 5.16;
        a.m('P31').rotation.x = 0;
        a.m('P31').rotation.y = 0;
        a.m('P31').rotation.z = 0;
        a.m('P31').position.x = -8.38;
        a.m('P31').position.y = 5.29;
        a.m('P31').position.z = -44.29;
		a.ogReset('P31');
        a.m('P31').scaling.x = 2.96;
        a.m('P31').scaling.y = 0.4;
        a.m('P31').scaling.z = 4;
        a.m('P32').rotation.x = 0;
        a.m('P32').rotation.y = 0;
        a.m('P32').rotation.z = 0;
        a.m('P32').position.x = -7.01;
        a.m('P32').position.y = 5.29;
        a.m('P32').position.z = -54.64;
		a.ogReset('P32');
        a.m('P32').scaling.x = 2.96;
        a.m('P32').scaling.y = 0.4;
        a.m('P32').scaling.z = 5.5;
    },
    physics_update: function() {},
    render_update: function() {}
}
