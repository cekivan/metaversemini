// public/js/renderers/wardrobe/universalRigAdapter.js
// Hibrit Evrensel İskelet Adaptörü (UniversalRigV2)
// Karakter 1 (classic_2) ve Karakter 2 (karakter_2 / K2) modellerinin kendi özgün çizimlerini
// hiç bozmadan, desteklemedikleri karşı-model / mağaza / K4C kıyafetlerini Evrensel Motorlar
// (GarmentEngine, HairEngine, HatEngine, FaceAccessoryEngine) üzerinden otomatik giydirir.
(function (global) {
    'use strict';

    function _rgb(hex) {
        const s = String(hex || '#3b82f6').trim();
        const m = s.match(/^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
        if (m) return [+m[1], +m[2], +m[3]];
        let c = s.replace('#', '');
        if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
        const n = parseInt(c, 16);
        return Number.isNaN(n) ? [59, 130, 246] : [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }

    function _shade(hex, amt, alpha) {
        const [r, g, b] = _rgb(hex);
        const f = v => Math.max(0, Math.min(255, Math.round(v + amt)));
        return alpha === undefined ? `rgb(${f(r)},${f(g)},${f(b)})` : `rgba(${f(r)},${f(g)},${f(b)},${alpha})`;
    }

    function _celN(ctx, fns, base, shadow, dx = 1.2, dy = 0.9) {
        ctx.save();
        for (let i = 0; i < fns.length; i++) {
            ctx.beginPath();
            fns[i](ctx);
            ctx.clip();
        }
        ctx.fillStyle = shadow;
        ctx.fillRect(-120, -120, 240, 240);
        ctx.save();
        ctx.translate(-dx, -dy);
        ctx.fillStyle = base;
        for (let i = 0; i < fns.length; i++) {
            ctx.beginPath();
            fns[i](ctx);
            ctx.fill();
        }
        ctx.restore();
        ctx.restore();
    }

    function _cel(ctx, pathFn, base, shadow, line, dx = 1.2, dy = 0.9, lineW = 0.72) {
        ctx.beginPath();
        pathFn(ctx);
        ctx.strokeStyle = line;
        ctx.lineWidth = lineW * 2;
        ctx.stroke();
        _celN(ctx, [pathFn], base, shadow, dx, dy);
    }

    const SHARED_STYLE = { shade: _shade, cel: _cel, celN: _celN, lineWidth: 0.72 };

    function _viewFromFacing(facing) {
        const f = (typeof global.normalize8WayFacing === 'function') ? global.normalize8WayFacing(facing) : (facing || 'down');
        const isLeft = (f === 'left' || f === 'down-left' || f === 'up-left');
        const eff = f === 'left' ? 'right' : (f === 'down-left' ? 'down-right' : (f === 'up-left' ? 'up-right' : f));
        const view = eff === 'down' ? 'front' : (eff === 'down-right' ? 'frontDiag' : (eff === 'right' ? 'side' : (eff === 'up-right' ? 'backDiag' : 'back')));
        return { facing: f, eff, isLeft, view };
    }

    function _cleanId(id) {
        if (!id || id === 'none') return '';
        let s = String(id);
        for (const pre of ['hats_', 'hair_', 'faces_', 'outfits_', 'tshirts_', 'shirts_', 'pants_', 'shoes_']) {
            if (s.startsWith(pre) && pre !== 'hair_' && pre !== 'pants_' && pre !== 'shoes_') {
                s = s.slice(pre.length);
            }
        }
        if (s.startsWith('hair_hair_')) s = s.slice(5);
        if (s.startsWith('pants_pants_')) s = s.slice(6);
        if (s.startsWith('shoes_shoes_')) s = s.slice(6);
        return s;
    }

    function _tint(v) {
        return (v && v !== 'original' && v !== 'none' && typeof v === 'string' && v.startsWith('#')) ? v : null;
    }

    // =========================================================================
    // 1. KARAKTER 1 (CLASSIC_2) HİBRİT ADAPTÖRÜ
    // =========================================================================
    const C2_NATIVE_HAIRS = new Set([
        'hair_long', 'hair_wavy', 'hair_ponytail', 'hair_braids', 'hair_bob',
        'hair_hijab', 'hair_blonde_curls', 'hair_bun_chopsticks', 'hair_redhead_wavy',
        'hair_pigtails_ribbon', 'hair_curly_brown'
    ]);
    const C2_NATIVE_HATS = new Set([
        'bere', 'kasket', 'fes', 'cowboy', 'korsan', 'sihirbaz', 'kulaklik',
        'k2_skater_bucket', 'beret_pink', 'crown'
    ]);
    const C2_NATIVE_OUTFITS = new Set([
        'outfit_c2_gentleman', 'outfit_c2_street_cool', 'outfit_c2_casual_polo', 'outfit_c2_femme_chic',
        'dress_pink', 'dress_black', 'dress_red', 'dress_emerald', 'dress_lavender', 'dress_bridal',
        'dress_vintage_polka', 'dress_ocean_blue', 'outfit_goth', 'outfit_business', 'outfit_boho',
        'outfit_sporty', 'outfit_turtleneck_skirt'
    ]);
    const C2_NATIVE_TOPS = new Set(['polo', 'hoodie', 'leather', 'skirt_crop', 'skirt_denim']);
    const C2_NATIVE_PANTS = new Set([
        'pants_classic_jeans', 'pants_classic_black', 'pants_classic_beige',
        'pants_classic_cargo_olive', 'pants_classic_white_skirt'
    ]);
    const C2_NATIVE_SHOES = new Set([
        'sneakers', 'classic', 'boots', 'heels', 'heels_gold', 'boots_thigh_high',
        'sandals_gladiator', 'flats', 'shoes_k2_high_sneakers', 'shoes_k2_nb_runner'
    ]);
    const C2_UNIVERSAL_FACES = new Set(['shadow_stubble_scar', 'cute_blush_freckles', 'goth_eyeliner_heart']);

    function _c2NeedsUniversalOutfit(id) {
        const k = _cleanId(id);
        return !!(k && !k.startsWith('costume_') && !C2_NATIVE_OUTFITS.has(k) && global.GarmentCatalog && global.GarmentCatalog.resolveOutfit(k));
    }
    function _c2NeedsUniversalTop(id) {
        const k = _cleanId(id);
        if (!k || k.startsWith('#') || k.startsWith('vest_reflector_') || C2_NATIVE_TOPS.has(k)) return false;
        return !!(global.GarmentCatalog && global.GarmentCatalog.resolve('top', k));
    }
    function _c2NeedsUniversalPants(id) {
        const k = _cleanId(id);
        if (!k || C2_NATIVE_PANTS.has(k)) return false;
        return !!(global.GarmentCatalog && global.GarmentCatalog.resolve('bottom', k));
    }
    function _c2NeedsUniversalShoes(id) {
        const k = _cleanId(id);
        if (!k || C2_NATIVE_SHOES.has(k)) return false;
        return !!(global.GarmentCatalog && global.GarmentCatalog.resolve('shoes', k));
    }
    function _c2NeedsUniversalHair(id) {
        const k = _cleanId(id);
        if (!k || C2_NATIVE_HAIRS.has(k)) return false;
        return !!(global.HairCatalog && global.HairCatalog.resolve(k));
    }
    function _c2NeedsUniversalHat(id) {
        const k = _cleanId(id);
        if (!k || k.startsWith('baret_') || C2_NATIVE_HATS.has(k)) return false;
        return !!(global.HatEngine && global.HatEngine.resolve(k));
    }

    function _makeHeadContract(rx, ry, view, female, hasHat) {
        const cx = view === 'side' ? -0.4 : (view === 'frontDiag' ? -0.2 : (view === 'backDiag' ? 0.2 : 0));
        let face = null;
        if (view === 'front') {
            face = {
                eyes: [{ x: -3.2, y: 0.4, s: 0.95, side: -1 }, { x: 3.2, y: 0.4, s: 0.95, side: 1 }],
                mouth: { x: 0, y: 4.8, s: 0.88 }, nose: { x: 0, y: 2.6 },
                blush: [{ x: -5.2, y: 3.2, s: 0.8 }, { x: 5.2, y: 3.2, s: 0.8 }]
            };
        } else if (view === 'frontDiag') {
            face = {
                eyes: [{ x: -0.9, y: 0.4, s: 0.95, side: -1 }, { x: 4.6, y: 0.3, s: 0.72, side: 1 }],
                mouth: { x: 2.4, y: 4.8, s: 0.8 }, nose: { x: 3.3, y: 2.6 },
                blush: [{ x: -3.5, y: 3.2, s: 0.8 }, { x: 6.4, y: 3.1, s: 0.5 }]
            };
        } else if (view === 'side') {
            face = {
                eyes: [{ x: 5.2, y: 0.3, s: 0.62, side: 1 }],
                mouth: { x: 6.8, y: 4.8, s: 0.55 }, nose: null,
                blush: [{ x: 3.8, y: 3.2, s: 0.7 }]
            };
        }
        return {
            head: {
                rx, ry, botY: ry, cx, sway: 0, view, female, hasHat, face,
                headPath: c => c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2)
            },
            style: SHARED_STYLE
        };
    }

    function _makeClassic2BodyRig(facing, isFemale, isSitting, legSwing, armSwing) {
        const info = _viewFromFacing(facing);
        const v = info.view;
        const sideish = (v === 'side');
        const sy = -8.0, hy = 7.5, wy = 0.5;
        const sW = sideish ? 4.8 : (isFemale ? 6.6 : 7.6);
        const wW = sideish ? 4.4 : (isFemale ? 5.2 : 6.6);
        const hW = sideish ? 4.8 : (isFemale ? 6.8 : 7.0);
        const d = {
            cx: 0, nx: 0, nb: 2.2,
            sL: sW, sR: sW, wL: wW, wR: wW, hL: hW, hR: hW,
            lobes: [{ x: -3.2, y: hy }, { x: 3.2, y: hy }]
        };
        const torsoPath = c => {
            c.moveTo(-sW, sy + 1);
            c.lineTo(sW, sy + 1);
            c.quadraticCurveTo(wW, wy, hW, hy + 1.5);
            c.quadraticCurveTo(0, hy + 2.8, -hW, hy + 1.5);
            c.quadraticCurveTo(-wW, wy, -sW, sy + 1);
            c.closePath();
        };
        const sw = legSwing || 0;
        const makeLeg = (hx, dir) => {
            if (isSitting) {
                const fwd = v === 'front' ? 0 : 4.5;
                return {
                    hip: { x: hx, y: hy },
                    knee: { x: hx + fwd * 0.7, y: hy + 4.2 },
                    ankle: { x: hx + fwd, y: hy + 8.5 },
                    lift: 0, footA: 0, soleShow: 0
                };
            }
            const dx = (v === 'side' || v === 'frontDiag' || v === 'backDiag') ? dir * sw * 0.75 : 0;
            const dy = (v === 'front' || v === 'back') ? dir * sw * 0.35 : 0;
            return {
                hip: { x: hx, y: hy },
                knee: { x: hx + dx * 0.55, y: hy + 6.2 + dy * 0.4 },
                ankle: { x: hx + dx, y: 19.8 + dy },
                lift: Math.max(0, -dy * 0.2), footA: 0, soleShow: 0
            };
        };
        const makeArm = (sx, ang) => {
            const a = isSitting ? 0.28 : (ang || 0);
            const el = { x: sx + Math.sin(a) * 5.2, y: sy + 2.0 + Math.cos(a) * 5.2 };
            const ha = { x: el.x + Math.sin(a * 0.8) * 4.8, y: el.y + Math.cos(a * 0.8) * 4.8 };
            return { sh: { x: sx, y: sy + 2.0 }, elbow: el, hand: ha };
        };
        const hipOff = sideish ? 1.0 : 3.2;
        const shOff = sideish ? 1.2 : (isFemale ? 7.6 : 8.6);
        return {
            info,
            rig: {
                view: v, isLeft: info.isLeft, female: isFemale, sit: !!isSitting, floor: false,
                bones: {
                    legs: { far: makeLeg(-hipOff, -1), near: makeLeg(hipOff, 1) },
                    arms: { far: makeArm(-shOff, -(armSwing || 0)), near: makeArm(shOff, armSwing || 0) }
                },
                body: {
                    sy, hy, wy, bx: 0, thighLen: 6.4, shinLen: 6.2, footScale: 0.96,
                    torsoDims: d, torsoPath,
                    legW: { tw0: 4.8, tw1: 3.8, sw0: 3.8, sw1: 3.0 },
                    armW: { cap: 3.6, uw0: 3.2, uw1: 2.8, fw0: 2.7, fw1: 2.3 }
                },
                style: SHARED_STYLE
            }
        };
    }

    // =========================================================================
    // 2. KARAKTER 2 (K2) HİBRİT ADAPTÖRÜ (Mevcut K2 çizimlerine dokunmaz!)
    // =========================================================================
    const K2_NATIVE_OUTFITS = new Set([
        'dress_k2_cyber_street', 'dress_k2_goth_grunge', 'dress_k2_scarlet_gala',
        'outfit_k2_tuxedo', 'outfit_k2_street_overcoat', 'outfit_k2_kpop_rebel',
        'outfit_k2_techwear_bomber', 'outfit_k2_cyber_chic', 'outfit_k2_cat',
        'outfit_c2_gentleman', 'outfit_c2_street_cool', 'outfit_c2_casual_polo', 'outfit_c2_femme_chic'
    ]);
    const K2_NATIVE_TOPS = new Set([
        'k2_cyber_street', 'k2_graffiti_oversize', 'top_k2_cyber_crop', 'top_k2_grunge_oversize',
        'top_k2_pastel_hoodie', 'top_k2_urban_hoodie', 'top_k2_hoodie', 'top_k2_y2k_butterfly_crop',
        'top_k2_y2k_crop', 'top_k2_boxy_street_tee', 'top_k2_boxy_tee', 'top_k2_corset_bustier',
        'top_k2_asymmetric_cutout', 'top_k2_asymm_cutout'
    ]);
    const K2_NATIVE_PANTS = new Set([
        'pants_k2_tactical_jogger', 'pants_k2_skater_cargo', 'pants_k2_cargo_mini',
        'pants_k2_flared_jeans', 'pants_k2_goth_fishnet', 'pants_k2_parachute_cargo',
        'pants_k2_wide_leg_denim', 'pants_k2_low_rise_flare', 'pants_k2_leather_cargo',
        'pants_classic_jeans', 'pants_classic_beige', 'pants_classic_cargo_olive'
    ]);
    const K2_NATIVE_SHOES = new Set([
        'shoes_k2_chunky_sneaker', 'shoes_k2_skate_pro', 'shoes_k2_goth_boots',
        'shoes_k2_high_sneakers', 'shoes_k2_nb_runner'
    ]);

    function _k2NeedsUniversalOutfit(id) {
        const k = _cleanId(id);
        return !!(k && !k.startsWith('costume_') && !K2_NATIVE_OUTFITS.has(k) && global.GarmentCatalog && global.GarmentCatalog.resolveOutfit(k));
    }
    function _k2NeedsUniversalTop(id) {
        const k = _cleanId(id);
        if (!k || k.startsWith('#') || k.startsWith('vest_reflector_') || K2_NATIVE_TOPS.has(k)) return false;
        return !!(global.GarmentCatalog && global.GarmentCatalog.resolve('top', k));
    }
    function _k2NeedsUniversalPants(id) {
        const k = _cleanId(id);
        if (!k || k.startsWith('#') || K2_NATIVE_PANTS.has(k)) return false;
        return !!(global.GarmentCatalog && global.GarmentCatalog.resolve('bottom', k));
    }
    function _k2NeedsUniversalShoes(id) {
        const k = _cleanId(id);
        if (!k || K2_NATIVE_SHOES.has(k)) return false;
        return !!(global.GarmentCatalog && global.GarmentCatalog.resolve('shoes', k));
    }

    function _makeK2BodyRig(effFacing, isLeft, isFemale, isSitting, bounceY, legsInfo, armsInfo) {
        const view = effFacing === 'down' ? 'front' : (effFacing === 'down-right' ? 'frontDiag' : (effFacing === 'right' ? 'side' : (effFacing === 'up-right' ? 'backDiag' : 'back')));
        const sideish = (view === 'side');
        const sy = -7.2 + (bounceY || 0);
        const hy = 6.8 + (bounceY || 0);
        const wy = (sy + hy) * 0.5 + 1.0;
        const sW = sideish ? 4.4 : (isFemale ? 6.2 : 7.4);
        const wW = sideish ? 4.0 : (isFemale ? 4.6 : 5.8);
        const hW = sideish ? 4.6 : (isFemale ? 6.4 : 6.2);
        const d = {
            cx: 0, nx: 0, nb: 2.2,
            sL: sW, sR: sW, wL: wW, wR: wW, hL: hW, hR: hW,
            lobes: [{ x: -3.0, y: hy }, { x: 3.0, y: hy }]
        };
        const torsoPath = c => {
            c.moveTo(-sW, sy + 1);
            c.lineTo(sW, sy + 1);
            c.quadraticCurveTo(wW, wy, hW, hy + 1.6);
            c.quadraticCurveTo(0, hy + 2.8, -hW, hy + 1.6);
            c.quadraticCurveTo(-wW, wy, -sW, sy + 1);
            c.closePath();
        };
        const convertLeg = (L, fallbackX) => {
            const hx = (L && typeof L.x === 'number') ? L.x : fallbackX;
            const hy0 = (L && typeof L.y === 'number') ? L.y : hy;
            if (isSitting) {
                const fwd = view === 'front' ? 0 : 5.2;
                return { hip: { x: hx, y: hy0 }, knee: { x: hx + fwd * 0.72, y: hy0 + 4.4 }, ankle: { x: hx + fwd, y: hy0 + 9.2 }, lift: 0, footA: 0, soleShow: 0 };
            }
            if (L && L.kin && L.kin.knee && L.kin.ankle) {
                return { hip: { x: hx, y: hy0 }, knee: L.kin.knee, ankle: L.kin.ankle, lift: L.kin.lift || 0, footA: L.kin.footAngle || 0, soleShow: 0 };
            }
            const ang = (L && L.angle) || 0;
            const knee = { x: hx + Math.sin(ang) * 6.8, y: hy0 + Math.cos(ang) * 6.8 };
            const ankle = { x: knee.x + Math.sin(ang * 0.85) * 6.2, y: Math.min(20.2, knee.y + Math.cos(ang * 0.85) * 6.2) };
            return { hip: { x: hx, y: hy0 }, knee, ankle, lift: 0, footA: 0, soleShow: 0 };
        };
        const convertArm = (A, fallbackX) => {
            const item = Array.isArray(A) ? A[0] : A;
            const sx = (item && typeof item.x === 'number') ? item.x : fallbackX;
            const sy0 = (item && typeof item.y === 'number') ? item.y : (sy + 2.0);
            if (item && item.bent) {
                const el = { x: sx + (item.elbowDx || 0), y: sy0 + (item.elbowDy || 5) };
                const ha = { x: sx + (item.wristDx || 0), y: sy0 + (item.wristDy || 10) };
                return { sh: { x: sx, y: sy0 }, elbow: el, hand: ha };
            }
            const ang = (item && item.angle) || 0;
            const bend = (item && item.elbowBend) || 0;
            const el = { x: sx + Math.sin(ang) * 5.6, y: sy0 + Math.cos(ang) * 5.6 };
            const ha = { x: el.x + Math.sin(ang + bend) * 5.0, y: el.y + Math.cos(ang + bend) * 5.0 };
            return { sh: { x: sx, y: sy0 }, elbow: el, hand: ha };
        };
        return {
            view, isLeft: !!isLeft, female: isFemale, sit: !!isSitting, floor: false,
            bones: {
                legs: {
                    far: convertLeg(legsInfo && legsInfo.far, -3.0),
                    near: convertLeg(legsInfo && legsInfo.near, 3.0)
                },
                arms: {
                    far: convertArm(armsInfo && armsInfo.far, -7.2),
                    near: convertArm(armsInfo && armsInfo.near, 7.2)
                }
            },
            body: {
                sy, hy, wy, bx: 0, thighLen: 6.8, shinLen: 6.2, footScale: 1.0,
                torsoDims: d, torsoPath,
                legW: { tw0: 4.8, tw1: 3.6, sw0: 3.6, sw1: 2.8 },
                armW: { cap: 4.0, uw0: 3.4, uw1: 2.9, fw0: 2.8, fw1: 2.3 }
            },
            style: SHARED_STYLE
        };
    }

    // =========================================================================
    // DIŞA AÇIK HİBRİT API
    // =========================================================================
    const UniversalRigAdapter = {
        // --- Karakter 1 (classic_2) ---
        resolveClassic2Garments(p) {
            if (!p || !global.GarmentCatalog || !global.GarmentEngine) return null;
            const outId = p.outfit;
            let outfitSpec = _c2NeedsUniversalOutfit(outId) ? global.GarmentCatalog.resolveOutfit(outId, _tint(p.outfitColor)) : null;
            let top = outfitSpec ? outfitSpec.top : (_c2NeedsUniversalTop(p.shirt || p.color) ? global.GarmentCatalog.resolve('top', p.shirt || p.color, _tint(p.shirtColor)) : null);
            let bottom = outfitSpec ? outfitSpec.bottom : (_c2NeedsUniversalPants(p.pants) ? global.GarmentCatalog.resolve('bottom', p.pants, _tint(p.pantsColor)) : null);
            let shoes = _c2NeedsUniversalShoes(p.shoes) ? global.GarmentCatalog.resolve('shoes', p.shoes, _tint(p.shoesColor)) : null;
            if (!top && !bottom && !shoes) return null;
            return { top, bottom, shoes, isOutfit: !!outfitSpec };
        },

        drawClassic2BodyLayer(ctx, pX, pY, p, facing, isFemale, isSitting, legSwing, armSwing, garments, layer) {
            if (!garments || !global.GarmentEngine) return false;
            const { info, rig } = _makeClassic2BodyRig(facing, isFemale, isSitting, legSwing, armSwing);
            const eng = global.GarmentEngine;
            ctx.save();
            ctx.translate(pX, pY);
            if (info.isLeft) ctx.scale(-1, 1);
            if (layer === 'farArm' && garments.top) {
                eng.drawArmSleeve(ctx, rig, rig.bones.arms.far, garments.top, true);
            } else if (layer === 'legs') {
                if (garments.bottom) {
                    eng.drawLegBottom(ctx, rig, rig.bones.legs.far, garments.bottom, true);
                    eng.drawLegBottom(ctx, rig, rig.bones.legs.near, garments.bottom, false);
                }
                if (garments.shoes) {
                    eng.drawShoe(ctx, rig, rig.bones.legs.far, garments.shoes, true);
                    eng.drawShoe(ctx, rig, rig.bones.legs.near, garments.shoes, false);
                }
            } else if (layer === 'torso') {
                if (garments.bottom) eng.drawPelvisBottom(ctx, rig, garments.bottom);
                if (garments.top) eng.drawTorsoTop(ctx, rig, garments.top);
            } else if (layer === 'nearArm' && garments.top) {
                eng.drawArmSleeve(ctx, rig, rig.bones.arms.near, garments.top, false);
                eng.drawShoulderBlend(ctx, rig, rig.bones.arms.near, garments.top);
            }
            ctx.restore();
            return true;
        },

        drawClassic2HeadAccessory(ctx, headX, headY, p, facing, isFemale, kind, part) {
            const info = _viewFromFacing(facing);
            const headRig = _makeHeadContract(10.0, 10.0, info.view, isFemale, !!(p && p.hat && p.hat !== 'none'));
            if (kind === 'hair') {
                if (!_c2NeedsUniversalHair(p && p.hair) || !global.HairEngine) return false;
                const item = global.HairCatalog.resolve(_cleanId(p.hair), _tint(p.hairColor));
                if (!item) return false;
                ctx.save();
                ctx.translate(headX, headY);
                if (info.isLeft) ctx.scale(-1, 1);
                global.HairEngine.drawHair(ctx, headRig, item, part || 'over');
                ctx.restore();
                return true;
            }
            if (kind === 'hat') {
                if (!_c2NeedsUniversalHat(p && p.hat) || !global.HatEngine) return false;
                const item = global.HatEngine.resolve(_cleanId(p.hat), _tint(p.hatColor));
                if (!item) return false;
                ctx.save();
                ctx.translate(headX, headY);
                if (info.isLeft) ctx.scale(-1, 1);
                global.HatEngine.draw(ctx, headRig, item);
                ctx.restore();
                return true;
            }
            if (kind === 'face') {
                const fId = _cleanId(p && p.face);
                if (!C2_UNIVERSAL_FACES.has(fId) || !global.FaceAccessoryEngine) return false;
                const item = global.FaceAccessoryEngine.resolve(fId, _tint(p.faceColor));
                if (!item) return false;
                ctx.save();
                ctx.translate(headX, headY);
                if (info.isLeft) ctx.scale(-1, 1);
                global.FaceAccessoryEngine.draw(ctx, headRig, item, item.layer);
                ctx.restore();
                return true;
            }
            return false;
        },

        // --- Karakter 2 (K2) ---
        resolveK2Garments(p) {
            if (!p || !global.GarmentCatalog || !global.GarmentEngine) return null;
            const outId = p.outfit;
            const outfitSpec = _k2NeedsUniversalOutfit(outId) ? global.GarmentCatalog.resolveOutfit(outId, _tint(p.outfitColor)) : null;
            const top = outfitSpec ? outfitSpec.top : (_k2NeedsUniversalTop(p.shirt || p.color) ? global.GarmentCatalog.resolve('top', p.shirt || p.color, _tint(p.shirtColor)) : null);
            const bottom = outfitSpec ? outfitSpec.bottom : (_k2NeedsUniversalPants(p.pants) ? global.GarmentCatalog.resolve('bottom', p.pants, _tint(p.pantsColor)) : null);
            const shoes = _k2NeedsUniversalShoes(p.shoes) ? global.GarmentCatalog.resolve('shoes', p.shoes, _tint(p.shoesColor)) : null;
            if (!top && !bottom && !shoes) return null;
            return { top, bottom, shoes, isOutfit: !!outfitSpec };
        },

        drawK2BodyOverlay(ctx, effFacing, isLeft, isFemale, isSitting, bounceY, legsInfo, armsInfo, garments, layer) {
            if (!garments || !global.GarmentEngine) return false;
            const rig = _makeK2BodyRig(effFacing, isLeft, isFemale, isSitting, bounceY, legsInfo, armsInfo);
            const eng = global.GarmentEngine;
            if (layer === 'farLeg') {
                if (garments.bottom) eng.drawLegBottom(ctx, rig, rig.bones.legs.far, garments.bottom, true);
                if (garments.shoes) eng.drawShoe(ctx, rig, rig.bones.legs.far, garments.shoes, true);
            } else if (layer === 'nearLeg') {
                if (garments.bottom) eng.drawLegBottom(ctx, rig, rig.bones.legs.near, garments.bottom, false);
                if (garments.shoes) eng.drawShoe(ctx, rig, rig.bones.legs.near, garments.shoes, false);
            } else if (layer === 'torso') {
                if (garments.bottom) eng.drawPelvisBottom(ctx, rig, garments.bottom);
                if (garments.top) eng.drawTorsoTop(ctx, rig, garments.top);
            } else if (layer === 'farArm' && garments.top) {
                eng.drawArmSleeve(ctx, rig, rig.bones.arms.far, garments.top, true);
            } else if (layer === 'nearArm' && garments.top) {
                eng.drawArmSleeve(ctx, rig, rig.bones.arms.near, garments.top, false);
                eng.drawShoulderBlend(ctx, rig, rig.bones.arms.near, garments.top);
            }
            return true;
        },

        drawK2HeadFallback(ctx, kind, id, colorOverride, effFacing, isFemale, hasHat, part) {
            const view = effFacing === 'down' ? 'front' : (effFacing === 'down-right' ? 'frontDiag' : (effFacing === 'right' ? 'side' : (effFacing === 'up-right' ? 'backDiag' : 'back')));
            const headRig = _makeHeadContract(10.0, 9.6, view, isFemale, !!hasHat);
            if (kind === 'hair' && global.HairCatalog && global.HairEngine) {
                const k = _cleanId(id);
                // K2 yerli saçlar için 'back' katmanını asla çift çizme
                if (part === 'back' && (k.startsWith('hair_k2_') || k === 'hair_curly_brown')) return false;
                const item = global.HairCatalog.resolve(k, _tint(colorOverride));
                if (!item) return false;
                ctx.save();
                ctx.translate(0, -2.4);
                global.HairEngine.drawHair(ctx, headRig, item, part || 'over');
                ctx.restore();
                return true;
            }
            if (kind === 'hat' && global.HatEngine) {
                const item = global.HatEngine.resolve(_cleanId(id), _tint(colorOverride));
                if (!item) return false;
                ctx.save();
                ctx.translate(0, -2.4);
                global.HatEngine.draw(ctx, headRig, item);
                ctx.restore();
                return true;
            }
            return false;
        }
    };

    global.UniversalRigAdapter = UniversalRigAdapter;
    if (typeof module !== 'undefined' && module.exports) {
        module.exports = UniversalRigAdapter;
    }
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
