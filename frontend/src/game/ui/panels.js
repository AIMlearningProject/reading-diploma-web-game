import Phaser from 'phaser';
import { CSS_COLORS, FONTS, INK, px } from './constants.js';
import { iconImage } from './icons.js';
import { SMALL_AMOUNT, inkCircle, inkShape } from './ink.js';
import { isPressOnCanvas } from './canvasPress.js';
import { isMotionReduced } from './motion.js';

/**
 * Shared surfaces for the Phaser UI, drawn the way ink.css draws the pupil's
 * pages. An ink outline means pressable, so a badge with nothing to press is a
 * flat sheet of paper with no line.
 */

const line = (weight, s) => Math.max(px(2), Math.round(weight * s));

/**
 * Wire a container up for input.
 *
 * Phaser tests a custom hit area in the object's local space, but first shifts
 * the tested point by displayOrigin -- and Container.displayOriginX is
 * `width * 0.5`. So never call setSize() on a container that carries a custom
 * hit area: width stays 0, displayOrigin stays 0, and the hit area can be
 * written in plain local coordinates. Every factory below relies on that.
 */
function wireInteraction(container, hitArea, contains, onClick, hoverScale) {
    container.setInteractive(hitArea, contains);
    wirePress(container, onClick, hoverScale, hoverScale * 0.9);
}

/**
 * Hover and press feedback, and the action. It acts only on a release that
 * follows a press made on the canvas on the same object (canvasPress.js).
 *
 * The scale eases over a few frames instead of jumping; with reduced motion it
 * still jumps. Only the press tween is replaced on the next change, so any
 * other tween running on the container is left alone.
 */
function wirePress(container, onClick, hoverScale, pressScale) {
    let isPressed = false;
    let scaleTween = null;
    const scaleTo = (target, duration) => {
        scaleTween?.stop();
        scaleTween = null;
        if (isMotionReduced() || !container.scene) {
            container.setScale(target);
            return;
        }
        scaleTween = container.scene.tweens.add({
            targets: container,
            scale: target,
            duration,
            ease: 'Quad.easeOut'
        });
    };
    container.input.cursor = 'pointer';
    container.on('pointerover', () => scaleTo(hoverScale, 95));
    container.on('pointerout', () => { scaleTo(1, 95); isPressed = false; });
    container.on('pointerdown', (pointer) => {
        if (!isPressOnCanvas(container.scene, pointer)) return;
        scaleTo(pressScale, 65);
        isPressed = true;
    });
    container.on('pointerup', () => {
        scaleTo(1, 80);
        if (isPressed && onClick) onClick();
        isPressed = false;
    });
    container.once('destroy', () => scaleTween?.stop());
}

function bodyText(scene, text, size, color = CSS_COLORS.NAVY) {
    return scene.add.text(0, 0, text, {
        fontFamily: FONTS.BODY,
        fontSize: `${Math.round(size)}px`,
        color,
        fontStyle: '800'
    });
}

/**
 * A popup's sheet, placed by its top-left corner. Drawn with the same line and
 * wobble as the buttons on it, so sheet and button read as one hand.
 */
export function makeInkPanel(scene, x, y, w, h, s = 1) {
    return inkShape(scene, x, y, w, h, {
        radius: 26 * s, line: line(INK.MID, s), drop: 11 * s, seed: 7, amount: SMALL_AMOUNT
    });
}

/**
 * Badge: optional icon, then a line of text.
 * `anchor` is 'left', 'right' or 'center' and decides how the badge sits
 * around `x`. `iconX`/`iconY`/`iconSize` are handed back so the caller can
 * stack extra state icons (loading, done) in the same slot.
 * Returns { container, label, icon, width, height, iconX, iconY, iconSize }.
 */
export function makeInkBadge(scene, x, y, text, options = {}) {
    const {
        iconKey = null,
        s = 1,
        anchor = 'left',
        fontSize = 20,
        fill = INK.PAPER,
        depth = 2000,
        onClick = null
    } = options;

    const padH = Math.round(16 * s);
    const padV = Math.round(11 * s);
    const iconSize = iconKey ? Math.round(24 * s) : 0;
    const iconGap = iconKey ? Math.round(9 * s) : 0;

    const label = bodyText(scene, text, fontSize * s);

    const w = padH + iconSize + iconGap + label.width + padH;
    const h = padV + Math.max(label.height, iconSize) + padV;
    const iconX = padH + iconSize / 2;
    const iconY = h / 2;

    let plate;
    if (onClick) {
        plate = inkShape(scene, 0, 0, w, h, {
            radius: 16 * s, fill, line: line(INK.MID, s), drop: 5 * s, seed: 2
        });
    } else {
        plate = scene.add.graphics();
        plate.fillStyle(INK.PAPER_INT, 1).fillRoundedRect(0, 0, w, h, 6 * s);
    }

    const children = [plate];
    let icon = null;
    if (iconKey) {
        icon = iconImage(scene, iconX, iconY, iconKey, iconSize);
        children.push(icon);
    }
    label.setPosition(padH + iconSize + iconGap, h / 2).setOrigin(0, 0.5);
    children.push(label);

    let originX = x;
    if (anchor === 'right') originX = x - w;
    else if (anchor === 'center') originX = x - w / 2;

    const container = scene.add.container(originX, y, children)
        .setScrollFactor(0)
        .setDepth(depth);

    if (onClick) {
        wireInteraction(container, new Phaser.Geom.Rectangle(0, 0, w, h), Phaser.Geom.Rectangle.Contains, onClick, 1.05);
    }

    return { container, label, icon, width: w, height: h, iconX, iconY, iconSize };
}

/**
 * The primary action of a popup: flat sun, like the primary buttons on the
 * pupil's pages. Anchored by its centre.
 */
export function makeInkButton(scene, x, y, text, options = {}) {
    const { s = 1, fontSize = 20, minWidth = 0, depth = 2000, onClick = null } = options;

    const label = bodyText(scene, text, fontSize * s).setOrigin(0.5);

    const w = Math.max(minWidth, label.width + 56 * s);
    const h = label.height + 28 * s;

    const plate = inkShape(scene, -w / 2, -h / 2, w, h, {
        radius: 16 * s, fill: INK.SUN, line: line(INK.MID, s), drop: 7 * s, seed: 3
    });

    const container = scene.add.container(x, y, [plate, label])
        .setScrollFactor(0)
        .setDepth(depth);
    // Content is centred on the container's origin, so the hit area is too.
    container.setInteractive(new Phaser.Geom.Rectangle(-w / 2, -h / 2, w, h), Phaser.Geom.Rectangle.Contains);
    wirePress(container, onClick, 1.03, 0.96);

    return { container, label, width: w, height: h };
}

/**
 * Speech bubble with a little tail pointing down at whatever it labels.
 * Anchored by its bottom centre, so (x, y) is the tip of the tail.
 */
export function makeInkTooltip(scene, x, y, text, options = {}) {
    // `side` is where the bubble sits from (x, y), which its tail points at:
    // 'above', or 'right' / 'left' for a speaker too near the top edge.
    const { s = 1, fontSize = 15, depth = 11, side = 'above' } = options;

    const label = bodyText(scene, text, Math.max(px(11), fontSize * s)).setOrigin(0.5);

    const w = label.width + 26 * s;
    const h = label.height + 14 * s;
    const tail = 9 * s;
    const weight = line(INK.SMALL, s);

    // Drawn for 'above' and turned for the sides: the tail's tip stays at (0, 0).
    const dir = side === 'right' ? 1 : side === 'left' ? -1 : 0;
    const bubble = dir === 0
        ? inkShape(scene, -w / 2, -h - tail, w, h, { radius: 11 * s, line: weight, seed: 6 })
        : inkShape(scene, dir > 0 ? tail : -tail - w, -h / 2, w, h, { radius: 11 * s, line: weight, seed: 6 });
    const tip = scene.add.graphics();
    tip.fillStyle(INK.PAPER_INT, 1).fillTriangle(-tail, -tail - weight, tail, -tail - weight, 0, 0);
    tip.lineStyle(weight, INK.OUTLINE_INT, 1)
        .beginPath()
        .moveTo(-tail, -tail - 1)
        .lineTo(0, 0)
        .lineTo(tail, -tail - 1)
        .strokePath();
    if (dir !== 0) tip.setRotation(dir > 0 ? Math.PI / 2 : -Math.PI / 2);

    if (dir === 0) label.setPosition(0, -h / 2 - tail);
    else label.setPosition(dir * (tail + w / 2), 0);

    return scene.add.container(x, y, [bubble, tip, label]).setDepth(depth);
}

const markerFill = ({ isCompleted, isResubmittable }) => {
    if (isResubmittable) return INK.VIOLET;
    return isCompleted ? INK.GREEN : INK.PAPER;
};

/**
 * A continent's sign on the world map: the round marker and the plate under it
 * are one shape, and the whole of it can be pressed. (0, 0) is the marker's
 * centre. `genre` is the book kind for this pupil's year, `state` is
 * { isCompleted, isResubmittable }, and `withMarker: false` draws the plate
 * without its marker (the world map now always passes true).
 */
export function makeContinentSign(scene, options) {
    const { level, name, genre, state, withMarker, s, onClick } = options;
    const { isResubmittable } = state;
    const k = s / INK.WORLD_SCALE;

    // The world map never shrinks the sheet below INK.SIGN_MIN_SCALE (it pans
    // instead), so a sign is always drawn with its plate.

    const nameText = bodyText(scene, name, Math.max(px(12), 13.5 * k)).setOrigin(0.5);
    nameText.setLetterSpacing(Math.max(px(0.3), 0.4 * k));

    const genreText = genre.label
        ? scene.add.text(0, 0, genre.label.toUpperCase(), {
            fontFamily: FONTS.BODY,
            fontSize: `${Math.max(px(11), Math.round(11.5 * k))}px`,
            color: genre.free ? '#7a6a4a' : '#8a5a12',
            fontStyle: '800',
            align: 'center',
            wordWrap: { width: Math.max(px(130), 150 * k) }
        }).setOrigin(0.5)
        : null;

    // Sent back by the teacher: say so on the plate, not only in the colour of
    // the marker, which means nothing on its own.
    const redoText = isResubmittable
        ? bodyText(scene, 'TEE UUDELLEEN', Math.max(px(10), 11 * k), '#FDFBF4').setOrigin(0.5)
        : null;

    const gap = 4 * k;
    const redoH = redoText ? redoText.height + 6 * k : 0;
    const redoGap = redoText ? 6 * k : 0;
    const innerW = Math.max(nameText.width, genreText?.width ?? 0, redoText ? redoText.width + 16 * k : 0);
    const textH = nameText.height + (genreText ? gap + genreText.height : 0) + redoGap + redoH;

    const plateTop = 12 * k;
    const topPad = 14 * k;
    const padH = 13 * k;
    const padBottom = 10 * k;
    const plateW = innerW + padH * 2;
    const plateH = topPad + textH + padBottom;

    const plate = inkShape(scene, -plateW / 2, plateTop, plateW, plateH, {
        radius: 13 * k, line: line(INK.SMALL, k), drop: 4 * k, seed: 10 + level
    });

    let y = plateTop + topPad;
    nameText.setY(y + nameText.height / 2);
    y += nameText.height;
    const children = [plate, nameText];
    if (genreText) {
        y += gap;
        genreText.setY(y + genreText.height / 2);
        y += genreText.height;
        children.push(genreText);
    }
    if (redoText) {
        y += redoGap;
        const tagW = redoText.width + 16 * k;
        const tag = scene.add.graphics();
        tag.fillStyle(INK.VIOLET_DEEP_INT, 1).fillRoundedRect(-tagW / 2, y, tagW, redoH, Math.min(redoH / 2, 8 * k));
        redoText.setY(y + redoH / 2);
        children.push(tag, redoText);
    }

    const r = 23 * k;
    if (withMarker) {
        children.push(
            inkCircle(scene, 0, 0, r, { fill: markerFill(state), line: line(INK.MID, k), drop: 3 * k, seed: 20 + level }),
            bodyText(scene, String(level), 20 * k).setOrigin(0.5)
        );
    }

    const container = scene.add.container(0, 0, children);
    const top = withMarker ? -r : plateTop;
    wireInteraction(
        container,
        new Phaser.Geom.Rectangle(-plateW / 2, top, plateW, plateTop + plateH - top),
        Phaser.Geom.Rectangle.Contains,
        onClick,
        1.05
    );
    return container;
}
