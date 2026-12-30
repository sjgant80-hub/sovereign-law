import { test } from 'node:test';
import assert from 'node:assert/strict';
import kit, { sentence } from '../src/sentence.mjs';

const PAGE = ['SUPPLY AGREEMENT', '', '3.1 The Buyer shall pay each invoice within', 'thirty days. The Buyer shall not withhold', 'any sum due.', '3.2 If payment is late the Seller may', 'charge interest at 4% a year.', '', '  ', 'Signed by Mr. Hale'];

test('a line in the middle of a clause brings its whole sentence, from the line it starts on to its full stop', () => {
  assert.equal(sentence(PAGE, 3, 3), '3.1 The Buyer shall pay each invoice within thirty days.');
  assert.equal(sentence(PAGE, 5, 5), 'The Buyer shall not withhold any sum due.');
  assert.equal(sentence(PAGE, 7, 7), '3.2 If payment is late the Seller may charge interest at 4% a year.');
});
test('a line that holds the end of one sentence and the start of the next brings both', () => assert.equal(sentence(PAGE, 4, 4), '3.1 The Buyer shall pay each invoice within thirty days. The Buyer shall not withhold any sum due.'));
test('a short line does not run on: a heading, an address, the last line of a paragraph', () => {
  const mail = ['From: A. Hale', 'Subject: shaft', 'I was aware of the shaft months ago. Keep this', 'between us until the survey is over.', 'Regards', 'A. Hale'];
  assert.equal(sentence(mail, 3, 3), 'I was aware of the shaft months ago. Keep this between us until the survey is over.'); assert.equal(sentence(mail, 2, 2), 'Subject: shaft'); assert.equal(sentence(mail, 4, 4), 'Keep this between us until the survey is over.');
  assert.equal(sentence(['abcdef', 'ghijklmnop'], 1, 1), 'abcdef ghijklmnop'); assert.equal(sentence(['abcde', 'ghijklmnop'], 1, 1), 'abcde');
});
test('a sentence that ended with the line before is left out', () => assert.equal(sentence(['It rained hard today.', 'Then it stopped.'], 2, 2), 'Then it stopped.'));
test('it never crosses an empty line, a numbered clause or the edge of the page', () => {
  assert.equal(sentence(PAGE, 1, 1), 'SUPPLY AGREEMENT'); assert.equal(sentence(PAGE, 10, 10), 'Signed by Mr. Hale'); assert.equal(sentence(PAGE, 9, 9), '');
  assert.equal(sentence(['One thing', '- two things', '(b) three things', '4) four'], 2, 2), '- two things'); assert.equal(sentence(['One thing', '• two things', 'and more'], 1, 1), 'One thing');
  assert.equal(sentence(['first', 'second'], 1, 2), 'first second'); assert.equal(sentence(['first', 'second'], 2, 2), 'first second');
});
test('a stop after a number, a title or inside a figure is not the end of a sentence', () => {
  assert.equal(sentence(['4. The Buyer shall pay Dr. Shah 0.5% under No. Seven', 'of the list! Then it ends.'], 1, 1), '4. The Buyer shall pay Dr. Shah 0.5% under No. Seven of the list!');
  assert.equal(sentence(['He said “pay now.” Then he left.', 'It was late.'], 2, 2), 'It was late.'); assert.equal(sentence(['Is it due? (Yes.) “Good.”'], 1, 1), 'Is it due? (Yes.) “Good.”');
  assert.equal(sentence(['It rained. Then', 'it stopped. Then sun.'], 2, 2), 'Then it stopped. Then sun.');
});
test('what is not a place on the page gives nothing, and nothing throws', () => {
  for (const [l, a, b] of [[null, 1, 1], ['text', 1, 1], [PAGE, 0, 1], [PAGE, 2, 1], [PAGE, 10, 11], [PAGE, 1.5, 2], [PAGE, 1, 2.5], [PAGE, '1', 1], [[], 1, 1]]) assert.equal(sentence(l, a, b), '');
  assert.equal(sentence(['first', 'second'], 0, 2), ''); assert.equal(sentence(['first', 'second'], 1.5, 2), '');
  assert.equal(sentence([null, 'a word', 7], 2, 2), 'a word'); assert.equal(kit.sentence, sentence);
});
