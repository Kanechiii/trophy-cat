import * as Phaser from 'phaser';
import { PAWS, RESULT_BOARD, RESULT_CARD, RESULT_GOAL, RESULT_REPORT, rankLook } from '../art/leaderboard';
import { typicalReaction } from '../game/award';
import type { RoundState } from '../game/round';
import { reactionText, skillReport } from '../game/report';
import { goalText } from '../game/goal';
import { pawsFor, type Entry, type Shelf } from '../game/shelf';
import { gameSound } from '../sound';
import { AT, GOAL, SHARE_AT, TURN, cuesBetween, resultCues, type TimedCue } from '../sound/result';
import { GoalBar } from './GoalBar';
import { Points, RED_INK, pointsText } from './Points';
import type { Box } from './Ring';

/** Enter a name, or make room for the next player. */
export const RESULT_BUTTONS: Box[] = [{ x: 158, y: 254, width: 160, height: 26 }, { x: 316, y: 254, width: 132, height: 26 }];
const EVERY = { paw: 0.09, field: 0.12, row: 0.07 };

const BLUE = 0x00aeef;

type Item = Phaser.GameObjects.Components.Visible & Phaser.GameObjects.GameObject;
type Facts = { player: Entry; shelf: Shelf; round: RoundState; named: boolean; readyAt: number; /** Seconds since the round ended. */ now: number; /** False when the player comes back from the name page. */ fresh: boolean };

/** After a round: the trophy the player won, and today's best beside it. It looks and opens like the leaderboard of the waiting screen. */
export class Result {
  private readonly box: Phaser.GameObjects.Container;
  private readonly steps: { at: number; item: Item }[] = [];
  private readonly points: Points;
  private readonly score: number;
  /** The two sides of the player's card. */
  private readonly sides: Phaser.GameObjects.Container[];
  private readonly goal: GoalBar;
  private readonly ribbon: Phaser.GameObjects.Image;
  private readonly cues: readonly TimedCue[];
  private heard: number;
  private readonly bars: { at: number; bar: Phaser.GameObjects.Rectangle; share: number }[] = [];

  constructor(private readonly scene: Phaser.Scene, depth: number, { player, shelf, round, named, readyAt, fresh, now }: Facts) {
    // Coming back from the name page repeats nothing.
    this.heard = now;
    this.cues = resultCues({ score: player.score, saved: player.saved ?? 0, lines: skillReport(round).lines.length, first: shelf.rank(player) === 1 });
    this.box = scene.add.container(0, 0).setDepth(depth);
    this.score = player.score;
    const look = rankLook(shelf.rank(player));

    const card = scene.add.container(RESULT_CARD.x, RESULT_CARD.y);
    const { trophy, medal, rank, paws, field } = RESULT_CARD;
    card.add(this.unfold('result_card', `_${look}`, fresh));
    this.box.add(card);
    this.points = new Points(scene, 0, RESULT_CARD.points, '*0', 'gold', 0.5).setScale(2);
    const filled = pawsFor(player.score);
    this.later(card, AT.trophy, [
      this.letters(0, RESULT_CARD.award, player.award.toUpperCase()),
      scene.add.sprite(trophy.x, trophy.y, player.trophy).play(`${player.trophy}/saved`),
      scene.add.sprite(medal.x, medal.y, 'medals').play(`medals/${look}`),
      this.letters(rank.x, rank.y, String(shelf.rank(player)), 'letters'),
    ]);
    this.later(card, AT.name, [this.letters(0, RESULT_CARD.name, player.name.toUpperCase())]);
    this.later(card, AT.paws, Array.from({ length: PAWS }, (_, i) => scene.add.image((i - (PAWS - 1) / 2) * paws.step, paws.y, 'icons', i < filled ? 'paw_on_0' : 'paw_off_0')), EVERY.paw);
    this.later(card, AT.points, [this.points, this.letters(0, RESULT_CARD.word, 'POINTS', 'letters')]);
    const fields: [icon: string, value: string, word: string][] = [
      ['saved', String(round.saved), 'SAVED'], ['combo', String(round.bestStreak), 'COMBO'], ['reaction', reactionText(typicalReaction(round.reactions)), 'REACTION'],
    ];
    this.later(card, AT.fields, fields.map(([icon, value, word], i) => {
      const width = 13 + value.length * 8;
      return scene.add.container(field.x[i]!, 0, [
        scene.add.image(-width / 2 + 5, field.number, 'icons', `${icon}_0`),
        this.letters(-width / 2 + 14, field.number, value).setOrigin(0, 0.5),
        this.letters(0, field.word, word, 'letters'),
      ]);
    }), EVERY.field);

    this.sides = [card, this.report(round)];

    const board = scene.add.container(RESULT_BOARD.x, RESULT_BOARD.y).setVisible(false);
    this.box.add(board);
    this.steps.push({ at: AT.board, item: board });
    board.add(this.unfold('result_board', '', fresh, AT.board));
    this.later(board, AT.rows, shelf.board(RESULT_BOARD.rows).map((entry, i) => this.row(entry, i, shelf, entry === player)), EVERY.row);

    this.ribbon = scene.add.image(RESULT_GOAL.x, RESULT_GOAL.y, 'result_goal', 'still_0').setOrigin(0, 0);
    this.later(board, GOAL.at, [this.ribbon]);
    this.later(board, GOAL.at + GOAL.seconds, [this.letters(0, RESULT_GOAL.words, goalText(shelf, player))]);

    this.goal = new GoalBar(scene, 'wide', shelf.saved - (player.saved ?? 0), shelf.saved);
    this.box.add([this.goal, this.goal.confetti]);
    this.later(this.box, AT.board, [this.goal]);

    // They come when they can be pressed.
    const button = ({ x, y, width, height }: Box, label: string, colour: string) =>
      scene.add.container(x, y, [scene.add.nineslice(0, 0, 'panels', `${colour}_0`, width, height), this.letters(0, -1, label)]);
    this.later(this.box, readyAt, [button(RESULT_BUTTONS[0]!, named ? 'CHANGE YOUR NAME' : 'ENTER YOUR NAME', 'white'), button(RESULT_BUTTONS[1]!, 'NEXT PLAYER', 'blue')]);
  }

  /** `time` counts from the end of the round. True once, when this player filled the booth's bar. */
  update(time: number): boolean {
    gameSound.play(cuesBetween(this.cues, this.heard, time));
    this.heard = time;
    for (const { at, item } of this.steps) item.setVisible(time >= at);
    const turned = Phaser.Math.Clamp((time - TURN.at) / TURN.seconds, 0, 1);
    this.sides.forEach((side, i) => side.setVisible(turned < 0.5 === (i === 0)).setScale(Math.abs(1 - 2 * turned), 1));
    const filled = this.goal.grow(time - SHARE_AT);
    // The ribbon opens from its middle.
    const open = 2 * Math.round((RESULT_GOAL.width / 2) * Phaser.Math.Easing.Cubic.Out(Phaser.Math.Clamp((time - GOAL.at) / GOAL.seconds, 0, 1)));
    this.ribbon.setCrop((RESULT_GOAL.width - open) / 2, 0, open, this.ribbon.height);
    for (const { at, bar, share } of this.bars) bar.setScale(share * Phaser.Math.Easing.Cubic.Out(Phaser.Math.Clamp((time - at) / TURN.bar, 0, 1)), 1);
    const share = Phaser.Math.Clamp((time - AT.points) / (AT.counted - AT.points), 0, 1);
    const shown = Math.round(this.score * Phaser.Math.Easing.Cubic.Out(share));
    this.points.write(`*${pointsText(shown)}`, shown < 0 ? 'red' : 'gold');
    return filled;
  }

  destroy() {
    this.box.destroy();
  }

  private report(round: RoundState) {
    const { head, row, left, right, barWidth, small, title } = RESULT_REPORT;
    const side = this.scene.add.container(RESULT_CARD.x, RESULT_CARD.y, [this.scene.add.image(0, 0, 'result_report', 'still_0'), this.letters(0, head, 'SKILL REPORT')]);
    this.box.add(side);
    const report = skillReport(round);
    const start = TURN.at + TURN.seconds + TURN.rows;
    report.lines.forEach(({ word, value, share }, i) => {
      const y = row.first + i * row.height;
      const bar = this.scene.add.rectangle(left - 1, y + row.bar - 3, barWidth + 2, 4, BLUE).setOrigin(0, 0).setScale(0, 1);
      this.bars.push({ at: start + i * TURN.every, bar, share });
      side.add([this.letters(left, y - 2, word).setOrigin(0, 0.5), bar]);
      this.later(side, start + i * TURN.every, [this.letters(right, y - 2, value).setOrigin(1, 0.5)]);
    });
    this.later(side, start + TURN.title, [this.letters(0, small, 'YOUR SKILL TITLE', 'letters'), this.letters(0, title, report.title.toUpperCase())]);
    return side;
  }

  private row(entry: Entry, i: number, shelf: Shelf, mine: boolean) {
    const { medal, name, points, firstRow, rowHeight } = RESULT_BOARD;
    const rank = entry.sample ? '-' : String(shelf.rank(entry));
    const score = this.letters(points, 0, pointsText(entry.score)).setOrigin(1, 0.5);
    if (entry.score < 0) score.setTint(RED_INK).setTintMode(Phaser.TintModes.FILL);
    return this.scene.add.container(0, firstRow + i * rowHeight, [
      ...(mine ? [this.scene.add.image(0, 0, 'result_row', 'still_0')] : []),
      this.scene.add.image(medal, 0, 'medals_small', `${entry.sample ? 'plain' : rankLook(shelf.rank(entry))}_0`),
      this.letters(medal, 0, rank, 'letters'),
      this.letters(name, 0, entry.name.toUpperCase()).setOrigin(0, 0.5),
      score,
    ]);
  }

  private unfold(sheet: string, look: string, fresh: boolean, wait = 0) {
    const sprite = this.scene.add.sprite(0, 0, sheet);
    if (!fresh) return sprite.play(`${sheet}/still${look}`);
    sprite.playAfterDelay(`${sheet}/open${look}`, wait * 1000).chain(`${sheet}/still${look}`);
    return sprite;
  }

  /** Adds these, and shows them from then on, one after the other. */
  private later(box: Phaser.GameObjects.Container, at: number, items: Item[], every = 0) {
    box.add(items);
    items.forEach((item, i) => this.steps.push({ at: at + i * every, item }));
  }

  private letters(x: number, y: number, text: string, font: 'bold' | 'letters' = 'bold') {
    return this.scene.add.bitmapText(x, y, `${font}_ink`, text).setLetterSpacing(-2).setOrigin(0.5);
  }
}
