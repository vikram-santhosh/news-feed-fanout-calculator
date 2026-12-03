'use strict';

const el = id => document.getElementById(id);
const couponOffer = el('coupon-offer');
if (couponOffer) {
  const expiresAt = couponOffer.querySelector('time').dateTime;
  couponOffer.hidden = Date.now() >= Date.parse(expiresAt);
}
const byLevel = { Staff: 2, Senior: 1, 'No Hire': 0 };
const requestedRound = new URLSearchParams(location.search).get('round');
const focusedRound = requestedRound && rounds.find(round => round.slug === requestedRound);
const activeRounds = focusedRound ? [focusedRound] : rounds;
const entries = activeRounds.flatMap((round, roundIndex) => {
  const roundLabel = focusedRound ? round.name : 'Round ' + (roundIndex + 1) + ' · ' + round.name;
  return round.questions.map((item, withinRound) => ({round, roundIndex, roundLabel, withinRound, item}));
});
const picks = [];
let index = 0;

el('progress').max = entries.length;
if (focusedRound) {
  document.title = focusedRound.name + ' | Check Your Staffiness';
  el('quiz-format').textContent = 'Practice ' + entries.length + ' decisions in the ' + focusedRound.name.toLowerCase() + ' round.';
  el('full-quiz').hidden = false;
}

function paragraph(text) {
  const p = document.createElement('p');
  p.textContent = text;
  return p;
}

function showWalkthrough(link, walkthrough) {
  link.hidden = !walkthrough;
  if (walkthrough) {
    link.href = walkthrough.url;
    link.textContent = walkthrough.label;
  }
}

function showQuestion(moveFocus = true) {
  const { round, roundLabel, withinRound, item } = entries[index];
  el('result').hidden = true;
  el('play').hidden = false;
  el('question').hidden = false;
  el('feedback').hidden = true;
  el('compare').open = false;
  el('position').textContent = roundLabel + ' · Question ' + (withinRound + 1) + '/' + round.questions.length;
  el('progress').value = picks.length;
  el('topic').textContent = item.title;
  el('prompt').textContent = item.prompt;
  el('choices').replaceChildren();
  item.choices.forEach(({answer}, choice) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'answer';
    radio.value = choice;
    radio.required = true;
    label.append(radio, document.createTextNode(answer));
    el('choices').append(label);
  });
  if (moveFocus) el('topic').focus();
}

el('question').addEventListener('submit', event => {
  event.preventDefault();
  const input = el('question').querySelector('input:checked');
  if (!input || picks.length !== index) return;
  const {item, withinRound, round} = entries[index];
  const answer = item.choices[Number(input.value)];
  picks.push(answer);
  el('progress').value = picks.length;
  el('question').hidden = true;
  el('selected').textContent = answer.answer;
  el('grade').textContent = answer.level;
  el('reason').textContent = answer.why;
  showWalkthrough(el('answer-walkthrough'), round.walkthrough?.afterQuestion === withinRound && round.walkthrough);
  el('alternatives').replaceChildren();
  for (const option of item.choices) {
    const heading = document.createElement('h3');
    heading.textContent = option.level;
    el('alternatives').append(heading, paragraph(option.answer), paragraph(option.why));
  }
  el('next').textContent = withinRound === 4 ? 'See round results' : 'Next question';
  el('feedback').hidden = false;
  el('grade').focus();
});

function showResults(overall) {
  const {roundIndex, roundLabel, withinRound, round} = entries[index];
  const start = overall ? 0 : index - withinRound;
  const answers = picks.slice(start);
  const counts = {Staff: 0, Senior: 0, 'No Hire': 0};
  let points = 0;
  for (const answer of answers) {
    counts[answer.level] += 1;
    points += byLevel[answer.level];
  }
  const avg = points / answers.length;
  el('result-label').textContent = overall ? 'All five rounds · Overall practice verdict' : roundLabel;
  el('verdict').textContent = avg >= 1.6 ? 'Staff' : avg >= 0.8 ? 'Senior' : 'No Hire';
  el('summary').textContent = counts.Staff + ' Staff · ' + counts.Senior + ' Senior · ' + counts['No Hire'] + ' No Hire. ' + points + ' of ' + (2 * answers.length) + ' practice points.';
  showWalkthrough(el('round-walkthrough'), !overall && round.walkthrough);
  el('review').replaceChildren();
  answers.forEach((answer, i) => {
    const details = document.createElement('details');
    const heading = document.createElement('summary');
    heading.textContent = answer.level + ' · ' + entries[start + i].item.title;
    details.append(heading, paragraph(answer.answer), paragraph(answer.why));
    el('review').append(details);
  });
  const last = index === entries.length - 1;
  const replay = overall || focusedRound;
  el('continue').textContent = replay ? 'Play again' : last ? 'See all 25 decisions' : 'Start round ' + (roundIndex + 2);
  el('continue').onclick = () => {
    if (replay) { index = 0; picks.length = 0; showQuestion(); }
    else if (last) showResults(true);
    else { index += 1; showQuestion(); }
  };
  el('play').hidden = true;
  el('result').hidden = false;
  el('verdict').focus();
}

el('next').addEventListener('click', () => {
  if (entries[index].withinRound === 4) showResults(false);
  else { index += 1; showQuestion(); }
});
showQuestion(false);
