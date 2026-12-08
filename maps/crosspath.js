var map = {
    title: "Cross Path",
    song: "env2",
    maker: "Kazil",
    spawn: [0, 0.5, 0],
    init: function() {
        a.p([0.35, -0.87, -1.97], [0, 0, 0], [2.82, 0.48, 5.16]);
        a.p([0.35, -0.88, -12.81], [0, 0, 0], [2.82, 0.48, 5.16]);
        a.p([0.35, -0.88, -7.33], [0, 0, 0], [2.82, 0.48, 5.16]);
        a.p([-0.04, 6.62, -200.84], [0, 0, 0], [10.86, 0.48, 22.58]);
        a.p([-13.55, 5.5, -54.93], [-1.57, 0, 0], [0.6, 18.18, 13.42]);
        a.p([7, 5.5, -59.27], [0, 0, 0], [0.6, 18.18, 9]);
        a.p([-11.5, 3, -83.43], [0, 0, -1.57], [8, 0.48, 14]);
        a.p([-8, 3, -83.43], [0, 0, 0], [8, 0.48, 14]);
        a.p([8, 3, -83.43], [0, 0, 0], [8, 0.48, 14]);
        a.p([11.5, 3, -83.43], [0, 0, -1.57], [8, 0.48, 14]);
        a.p([0, 2.26, -75.66], [0.79, 0, 0], [0.6, 0.2, 6]);
        a.p([0, 2.26, -75.66], [-0.79, 0, 0], [0.6, 0.2, 6]);
        a.p([0, -1.76, -54.14], [-0.79, 0, 0], [0.6, 0.2, 6]);
        a.p([0, -1.76, -54.14], [0.79, 0, 0], [0.6, 0.2, 6]);
        a.p([0, 10.48, -112.3], [0.4, 0, 0], [2.6, 0.2, 18]);
        a.p([0, 10.55, -112.3], [-0.4, 0, 0], [2.6, 0.2, 18]);
        a.p([-7, 5.5, -59.27], [0, 0, 0], [0.6, 18.18, 9]);
        a.p([13.55, 5.5, -54.93], [-1.57, 0, 0], [0.6, 18.18, 13.42]);
        a.p([-0.26, 8.55, -143.94], [0, 0, 0], [9.16, 0.48, 11.54]);
        a.y([5.7, 4.91, -98.07], [0.35, 2.09, 0], [4.8, 20, 4.8]);
        a.y([-5.7, 4.91, -98.07], [-0.35, 2.09, 0], [4.8, 20, 4.8]);
        a.p([0.35, -0.9, -44.54], [0, 0, 0], [3.74, 0.48, 7.92]);
        a.p([0.35, -0.9, -19.9], [0, 0, 0], [3.74, 0.48, 7.92]);
        a.p([0.35, -0.9, -36.35], [0, 0, 0], [3.74, 0.48, 7.92]);
        a.p([0.35, -0.9, -28.08], [0, 0, 0], [3.74, 0.48, 7.92]);
        a.p([0.35, -0.88, -44.54], [0, 0, 0], [3.74, 0.48, 7.92]);
        a.p([0.35, -0.88, -19.9], [0, 0, 0], [3.74, 0.48, 7.92]);
        a.p([0.35, -0.88, -36.35], [0, 0, 0], [3.74, 0.48, 7.92]);
        a.p([0.35, -0.88, -28.08], [0, 0, 0], [3.74, 0.48, 7.92]);
        a.p([-3.5, 10, -122.88], [0, 0, 0], [2.82, 0.48, 5.16]);
        a.p([3.5, 10, -122.88], [0, 0, 0], [2.82, 0.48, 5.16]);
        a.p([0, 5.55, -152.23], [0, 0, 0], [6, 6, 6]);
        a.e([-0.62, 6.95, -211.01]);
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
        a.u('Y0');
        a.u('Y1');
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
    },
    section_id: 0,
    section_update: function() {
        let PZ = player.position.z;
        switch (this.section_id) {
            case 0:
                if (PZ < -4.789999999999999) {
                    steer = default_steer * 1.5;
                    this.section_id += 1
                }
                break;
            case 1:
                a.changePosition('P19', 'x', -0.04000000000000001);
                a.changePosition('P20', 'x', -0.05);
                a.changePosition('P21', 'x', -0.06);
                a.changePosition('P22', 'x', -0.085);
                a.changePosition('P23', 'x', 0.04000000000000001);
                a.changePosition('P24', 'x', 0.05);
                a.changePosition('P25', 'x', 0.06);
                a.changePosition('P26', 'x', 0.085);
                if (PZ < -48.63) {
                    steer = default_steer;
                    this.section_id += 1
                }
                break;
            case 2:
                if (PZ < -48.790000000000006) {
                    update.set_gravity(default_gravity * -0.34);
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
                a.m('Y0').undefined += undefined;
                a.m('Y1').undefined += undefined;
                if (PZ < -63.75) {
                    update.set_gravity(default_gravity);
                    this.section_id += 1
                }
                break;
            case 4:
                if (PZ < -63.879999999999995) {
                    update.set_gravity(default_gravity * 0.5);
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
                a.m('Y0').undefined += undefined;
                a.m('Y1').undefined += undefined;
                if (PZ < -82.25999999999999) {
                    update.set_gravity(default_gravity);
                    this.section_id += 1
                }
                break;
            case 6:
                if (PZ < -82.4) {
                    update.set_gravity(default_gravity * 3.0);
                    this.section_id += 1
                }
                break;
            case 7:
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
                a.m('Y0').undefined += undefined;
                a.m('Y1').undefined += undefined;
                if (PZ < -90.28) {
                    update.set_gravity(default_gravity);
                    this.section_id += 1
                }
                break;
            case 8:
                if (PZ < -121.00000000000001) {
                    this.section_id += 1
                }
                break;
            case 9:
                a.changePosition('P27', 'z', -0.25);
                a.changePosition('P27', 'x', -0.05);
                a.changeRotation('P27', 'y', -0.010000000000000002);
                a.changePosition('P28', 'z', -0.25);
                a.changePosition('P28', 'x', 0.05);
                a.changeRotation('P28', 'y', 0.010000000000000002);
                if (PZ < -139.22000000000003) {
                    this.section_id += 1
                }
                break;
            case 10:
                if (PZ < -149.52) {
                    this.section_id += 1
                }
                break;
            case 11:
                a.changeRotation('P29', 'z', 0.03);
                a.changeRotation('P29', 'x', 0.010000000000000002);
                a.changePosition('P29', 'z', -0.22000000000000003);
                a.changeRotation('P29', 'y', 0.03);
                if (PZ < -189.92) {
                    this.section_id += 1
                }
                break;
        }
    },
    reset: function() {
        this.section_id = 0;
        a.m('P0').rotation.x = 0;
        a.m('P0').rotation.y = 0;
        a.m('P0').rotation.z = 0;
        a.m('P0').position.x = 0.35;
        a.m('P0').position.y = -0.87;
        a.m('P0').position.z = -1.97;
		a.ogReset('P0');
        a.m('P0').scaling.x = 2.82;
        a.m('P0').scaling.y = 0.48;
        a.m('P0').scaling.z = 5.16;
        a.m('P1').rotation.x = 0;
        a.m('P1').rotation.y = 0;
        a.m('P1').rotation.z = 0;
        a.m('P1').position.x = 0.35;
        a.m('P1').position.y = -0.88;
        a.m('P1').position.z = -12.81;
		a.ogReset('P1');
        a.m('P1').scaling.x = 2.82;
        a.m('P1').scaling.y = 0.48;
        a.m('P1').scaling.z = 5.16;
        a.m('P2').rotation.x = 0;
        a.m('P2').rotation.y = 0;
        a.m('P2').rotation.z = 0;
        a.m('P2').position.x = 0.35;
        a.m('P2').position.y = -0.88;
        a.m('P2').position.z = -7.33;
		a.ogReset('P2');
        a.m('P2').scaling.x = 2.82;
        a.m('P2').scaling.y = 0.48;
        a.m('P2').scaling.z = 5.16;
        a.m('P3').rotation.x = 0;
        a.m('P3').rotation.y = 0;
        a.m('P3').rotation.z = 0;
        a.m('P3').position.x = -0.04;
        a.m('P3').position.y = 6.62;
        a.m('P3').position.z = -200.84;
		a.ogReset('P3');
        a.m('P3').scaling.x = 10.86;
        a.m('P3').scaling.y = 0.48;
        a.m('P3').scaling.z = 22.58;
        a.m('P4').rotation.x = 0;
        a.m('P4').rotation.y = -1.57;
        a.m('P4').rotation.z = 0;
        a.m('P4').position.x = -13.55;
        a.m('P4').position.y = 5.5;
        a.m('P4').position.z = -54.93;
		a.ogReset('P4');
        a.m('P4').scaling.x = 0.6;
        a.m('P4').scaling.y = 18.18;
        a.m('P4').scaling.z = 13.42;
        a.m('P5').rotation.x = 0;
        a.m('P5').rotation.y = 0;
        a.m('P5').rotation.z = 0;
        a.m('P5').position.x = 7;
        a.m('P5').position.y = 5.5;
        a.m('P5').position.z = -59.27;
		a.ogReset('P5');
        a.m('P5').scaling.x = 0.6;
        a.m('P5').scaling.y = 18.18;
        a.m('P5').scaling.z = 9;
        a.m('P6').rotation.x = 0;
        a.m('P6').rotation.y = 0;
        a.m('P6').rotation.z = -1.57;
        a.m('P6').position.x = -11.5;
        a.m('P6').position.y = 3;
        a.m('P6').position.z = -83.43;
		a.ogReset('P6');
        a.m('P6').scaling.x = 8;
        a.m('P6').scaling.y = 0.48;
        a.m('P6').scaling.z = 14;
        a.m('P7').rotation.x = 0;
        a.m('P7').rotation.y = 0;
        a.m('P7').rotation.z = 0;
        a.m('P7').position.x = -8;
        a.m('P7').position.y = 3;
        a.m('P7').position.z = -83.43;
		a.ogReset('P7');
        a.m('P7').scaling.x = 8;
        a.m('P7').scaling.y = 0.48;
        a.m('P7').scaling.z = 14;
        a.m('P8').rotation.x = 0;
        a.m('P8').rotation.y = 0;
        a.m('P8').rotation.z = 0;
        a.m('P8').position.x = 8;
        a.m('P8').position.y = 3;
        a.m('P8').position.z = -83.43;
		a.ogReset('P8');
        a.m('P8').scaling.x = 8;
        a.m('P8').scaling.y = 0.48;
        a.m('P8').scaling.z = 14;
        a.m('P9').rotation.x = 0;
        a.m('P9').rotation.y = 0;
        a.m('P9').rotation.z = -1.57;
        a.m('P9').position.x = 11.5;
        a.m('P9').position.y = 3;
        a.m('P9').position.z = -83.43;
		a.ogReset('P9');
        a.m('P9').scaling.x = 8;
        a.m('P9').scaling.y = 0.48;
        a.m('P9').scaling.z = 14;
        a.m('P10').rotation.x = 0;
        a.m('P10').rotation.y = 0.79;
        a.m('P10').rotation.z = 0;
        a.m('P10').position.x = 0;
        a.m('P10').position.y = 2.26;
        a.m('P10').position.z = -75.66;
		a.ogReset('P10');
        a.m('P10').scaling.x = 0.6;
        a.m('P10').scaling.y = 0.2;
        a.m('P10').scaling.z = 6;
        a.m('P11').rotation.x = 0;
        a.m('P11').rotation.y = -0.79;
        a.m('P11').rotation.z = 0;
        a.m('P11').position.x = 0;
        a.m('P11').position.y = 2.26;
        a.m('P11').position.z = -75.66;
		a.ogReset('P11');
        a.m('P11').scaling.x = 0.6;
        a.m('P11').scaling.y = 0.2;
        a.m('P11').scaling.z = 6;
        a.m('P12').rotation.x = 0;
        a.m('P12').rotation.y = -0.79;
        a.m('P12').rotation.z = 0;
        a.m('P12').position.x = 0;
        a.m('P12').position.y = -1.76;
        a.m('P12').position.z = -54.14;
		a.ogReset('P12');
        a.m('P12').scaling.x = 0.6;
        a.m('P12').scaling.y = 0.2;
        a.m('P12').scaling.z = 6;
        a.m('P13').rotation.x = 0;
        a.m('P13').rotation.y = 0.79;
        a.m('P13').rotation.z = 0;
        a.m('P13').position.x = 0;
        a.m('P13').position.y = -1.76;
        a.m('P13').position.z = -54.14;
		a.ogReset('P13');
        a.m('P13').scaling.x = 0.6;
        a.m('P13').scaling.y = 0.2;
        a.m('P13').scaling.z = 6;
        a.m('P14').rotation.x = 0;
        a.m('P14').rotation.y = 0.4;
        a.m('P14').rotation.z = 0;
        a.m('P14').position.x = 0;
        a.m('P14').position.y = 10.48;
        a.m('P14').position.z = -112.3;
		a.ogReset('P14');
        a.m('P14').scaling.x = 2.6;
        a.m('P14').scaling.y = 0.2;
        a.m('P14').scaling.z = 18;
        a.m('P15').rotation.x = 0;
        a.m('P15').rotation.y = -0.4;
        a.m('P15').rotation.z = 0;
        a.m('P15').position.x = 0;
        a.m('P15').position.y = 10.55;
        a.m('P15').position.z = -112.3;
		a.ogReset('P15');
        a.m('P15').scaling.x = 2.6;
        a.m('P15').scaling.y = 0.2;
        a.m('P15').scaling.z = 18;
        a.m('P16').rotation.x = 0;
        a.m('P16').rotation.y = 0;
        a.m('P16').rotation.z = 0;
        a.m('P16').position.x = -7;
        a.m('P16').position.y = 5.5;
        a.m('P16').position.z = -59.27;
		a.ogReset('P16');
        a.m('P16').scaling.x = 0.6;
        a.m('P16').scaling.y = 18.18;
        a.m('P16').scaling.z = 9;
        a.m('P17').rotation.x = 0;
        a.m('P17').rotation.y = -1.57;
        a.m('P17').rotation.z = 0;
        a.m('P17').position.x = 13.55;
        a.m('P17').position.y = 5.5;
        a.m('P17').position.z = -54.93;
		a.ogReset('P17');
        a.m('P17').scaling.x = 0.6;
        a.m('P17').scaling.y = 18.18;
        a.m('P17').scaling.z = 13.42;
        a.m('P18').rotation.x = 0;
        a.m('P18').rotation.y = 0;
        a.m('P18').rotation.z = 0;
        a.m('P18').position.x = -0.26;
        a.m('P18').position.y = 8.55;
        a.m('P18').position.z = -143.94;
		a.ogReset('P18');
        a.m('P18').scaling.x = 9.16;
        a.m('P18').scaling.y = 0.48;
        a.m('P18').scaling.z = 11.54;
        a.m('Y0').rotation.x = 2.09;
        a.m('Y0').rotation.y = 0.35;
        a.m('Y0').rotation.z = 0;
        a.m('Y0').position.x = 5.7;
        a.m('Y0').position.y = 4.91;
        a.m('Y0').position.z = -98.07;
		a.ogReset('Y0');
        a.m('Y0').scaling.x = 4.8;
        a.m('Y0').scaling.y = 20;
        a.m('Y0').scaling.z = 4.8;
        a.m('Y1').rotation.x = 2.09;
        a.m('Y1').rotation.y = -0.35;
        a.m('Y1').rotation.z = 0;
        a.m('Y1').position.x = -5.7;
        a.m('Y1').position.y = 4.91;
        a.m('Y1').position.z = -98.07;
		a.ogReset('Y1');
        a.m('Y1').scaling.x = 4.8;
        a.m('Y1').scaling.y = 20;
        a.m('Y1').scaling.z = 4.8;
        a.m('P19').rotation.x = 0;
        a.m('P19').rotation.y = 0;
        a.m('P19').rotation.z = 0;
        a.m('P19').position.x = 0.35;
        a.m('P19').position.y = -0.9;
        a.m('P19').position.z = -44.54;
		a.ogReset('P19');
        a.m('P19').scaling.x = 3.74;
        a.m('P19').scaling.y = 0.48;
        a.m('P19').scaling.z = 7.92;
        a.m('P20').rotation.x = 0;
        a.m('P20').rotation.y = 0;
        a.m('P20').rotation.z = 0;
        a.m('P20').position.x = 0.35;
        a.m('P20').position.y = -0.9;
        a.m('P20').position.z = -19.9;
		a.ogReset('P20');
        a.m('P20').scaling.x = 3.74;
        a.m('P20').scaling.y = 0.48;
        a.m('P20').scaling.z = 7.92;
        a.m('P21').rotation.x = 0;
        a.m('P21').rotation.y = 0;
        a.m('P21').rotation.z = 0;
        a.m('P21').position.x = 0.35;
        a.m('P21').position.y = -0.9;
        a.m('P21').position.z = -36.35;
		a.ogReset('P21');
        a.m('P21').scaling.x = 3.74;
        a.m('P21').scaling.y = 0.48;
        a.m('P21').scaling.z = 7.92;
        a.m('P22').rotation.x = 0;
        a.m('P22').rotation.y = 0;
        a.m('P22').rotation.z = 0;
        a.m('P22').position.x = 0.35;
        a.m('P22').position.y = -0.9;
        a.m('P22').position.z = -28.08;
		a.ogReset('P22');
        a.m('P22').scaling.x = 3.74;
        a.m('P22').scaling.y = 0.48;
        a.m('P22').scaling.z = 7.92;
        a.m('P23').rotation.x = 0;
        a.m('P23').rotation.y = 0;
        a.m('P23').rotation.z = 0;
        a.m('P23').position.x = 0.35;
        a.m('P23').position.y = -0.88;
        a.m('P23').position.z = -44.54;
		a.ogReset('P23');
        a.m('P23').scaling.x = 3.74;
        a.m('P23').scaling.y = 0.48;
        a.m('P23').scaling.z = 7.92;
        a.m('P24').rotation.x = 0;
        a.m('P24').rotation.y = 0;
        a.m('P24').rotation.z = 0;
        a.m('P24').position.x = 0.35;
        a.m('P24').position.y = -0.88;
        a.m('P24').position.z = -19.9;
		a.ogReset('P24');
        a.m('P24').scaling.x = 3.74;
        a.m('P24').scaling.y = 0.48;
        a.m('P24').scaling.z = 7.92;
        a.m('P25').rotation.x = 0;
        a.m('P25').rotation.y = 0;
        a.m('P25').rotation.z = 0;
        a.m('P25').position.x = 0.35;
        a.m('P25').position.y = -0.88;
        a.m('P25').position.z = -36.35;
		a.ogReset('P25');
        a.m('P25').scaling.x = 3.74;
        a.m('P25').scaling.y = 0.48;
        a.m('P25').scaling.z = 7.92;
        a.m('P26').rotation.x = 0;
        a.m('P26').rotation.y = 0;
        a.m('P26').rotation.z = 0;
        a.m('P26').position.x = 0.35;
        a.m('P26').position.y = -0.88;
        a.m('P26').position.z = -28.08;
		a.ogReset('P26');
        a.m('P26').scaling.x = 3.74;
        a.m('P26').scaling.y = 0.48;
        a.m('P26').scaling.z = 7.92;
        a.m('P27').rotation.x = 0;
        a.m('P27').rotation.y = 0;
        a.m('P27').rotation.z = 0;
        a.m('P27').position.x = -3.5;
        a.m('P27').position.y = 10;
        a.m('P27').position.z = -122.88;
		a.ogReset('P27');
        a.m('P27').scaling.x = 2.82;
        a.m('P27').scaling.y = 0.48;
        a.m('P27').scaling.z = 5.16;
        a.m('P28').rotation.x = 0;
        a.m('P28').rotation.y = 0;
        a.m('P28').rotation.z = 0;
        a.m('P28').position.x = 3.5;
        a.m('P28').position.y = 10;
        a.m('P28').position.z = -122.88;
		a.ogReset('P28');
        a.m('P28').scaling.x = 2.82;
        a.m('P28').scaling.y = 0.48;
        a.m('P28').scaling.z = 5.16;
        a.m('P29').rotation.x = 0;
        a.m('P29').rotation.y = 0;
        a.m('P29').rotation.z = 0;
        a.m('P29').position.x = 0;
        a.m('P29').position.y = 5.55;
        a.m('P29').position.z = -152.23;
		a.ogReset('P29');
        a.m('P29').scaling.x = 6;
        a.m('P29').scaling.y = 6;
        a.m('P29').scaling.z = 6;
    },
    physics_update: function() {},
    render_update: function() {}
}