'use strict';

// Each item has one supported decision under the assumptions in its prompt.
const items = [
  {
    topic: 'When does Dana get one check mark?',
    prompt: 'One check means the service can recover the message after the chat server restarts. Chen is offline. When should the server tell Dana it accepted her message?',
    choices: [
      ['After the socket gateway puts the message in its in-memory queue.', 'A restart can erase the queue after Dana sees the check.'],
      ['After the conversation store confirms a durable append.', 'The committed message can be recovered while Chen is still offline.'],
      ['After Chen’s device stores the message and sends a receipt.', 'That proves delivery, but an offline recipient would hold up confirmation of an already accepted send.']
    ],
    correct: 1,
    takeaway: 'Draw separate events for server acceptance and device delivery.'
  },
  {
    topic: 'The reply disappears in the tunnel',
    prompt: 'The server saves Dana’s message, but its reply never reaches her phone. The app restarts and retries. Which identifier lets the service recognize the original send?',
    choices: [
      ['The conversation sequence from the reply to the first send.', 'The lost reply contained that sequence. Dana’s phone never learned it.'],
      ['A hash of Dana’s text and the conversation ID.', 'Dana might intentionally send the same text twice in the same conversation.'],
      ['A client message ID saved with the pending message before the first send.', 'The phone can repeat that ID after a crash, even if it never received a reply.']
    ],
    correct: 2,
    takeaway: 'Test whether the sender still knows the retry key after losing the entire reply.'
  },
  {
    topic: 'Two copies arrive together',
    prompt: 'The original request was delayed. It arrives at the same time as the retry, on a different chat server. Which store operation leaves one message in conversation history?',
    choices: [
      ['Commit the message and its unique request key atomically. The losing request reads the winner’s result.', 'The uniqueness check and the durable message share one commit, including when the two requests race.'],
      ['Check for the key, append a message on a miss, then record the key in a later write.', 'Both servers can observe a miss before either records the key. A crash between writes also leaves a gap.'],
      ['Append both requests and have Chen’s app hide duplicate bubbles.', 'That can tidy up one screen while history, notifications, and unread counts still see two messages.']
    ],
    correct: 0,
    takeaway: 'Put your finger on the single commit that makes concurrent retries safe.'
  },
  {
    topic: 'Mobile wants seven days of retries',
    prompt: 'The mobile app retries for seven days. The service forgets request keys after one day. Storage is tight. What would you settle with the mobile team before launch?',
    choices: [
      ['Keep both limits and have mobile retry less often after the first day.', 'A slower retry can still arrive after the service forgets the key.'],
      ['Agree on a supported retry window, retain keys through it, and reconcile older sends before offering a resend.', 'Both teams now share a deadline and a recovery path for a phone returning late. The window gives storage a cost to estimate.'],
      ['Keep both limits and have the UI remove duplicate messages until the next app restart.', 'A local fix neither protects the durable history nor survives another device opening the conversation.']
    ],
    correct: 1,
    followup: true,
    takeaway: 'Put client retry duration, server retention, and stale-send recovery in the same contract.'
  },
  {
    topic: 'Chen reconnects during a live delivery',
    prompt: 'Chen’s phone has stored messages through 41. Message 42 is committed. As the phone reconnects, 43 arrives live while history sync is still running. How should it recover?',
    choices: [
      ['Advance the saved cursor to 43 immediately, then ask the server for anything after 43.', 'That cursor can skip the already committed message 42.'],
      ['Replay everything after 41 and append each live or replayed message as it arrives.', 'History and live delivery can both carry 43. Appending every arrival can show it twice or out of order.'],
      ['Sync after 41, merge live and replayed entries by message ID, and advance the saved cursor only through confirmed history.', 'Overlap is safe with deduplication. The confirmed sync position avoids skipping 42, even when live delivery runs ahead.']
    ],
    correct: 2,
    followup: true,
    takeaway: 'Race a live delivery against recovery and trace both the visible history and the saved cursor.'
  }
];

const el = id => document.getElementById(id);
const answers = Array(items.length).fill(null);
let index = 0;

function renderQuestion(moveFocus = true) {
  const item = items[index];
  el('question').hidden = false;
  el('result').hidden = true;
  el('position').textContent = 'Question ' + (index + 1) + ' of ' + items.length;
  el('progress').max = items.length;
  el('progress').value = index + 1;
  el('topic').textContent = item.topic;
  el('prompt').textContent = item.prompt;
  el('choices').replaceChildren();
  item.choices.forEach(([answer], choice) => {
    const label = document.createElement('label');
    const radio = document.createElement('input');
    radio.type = 'radio';
    radio.name = 'answer';
    radio.value = choice;
    radio.required = true;
    radio.checked = answers[index] === choice;
    label.append(radio, document.createTextNode(answer));
    el('choices').append(label);
  });
  el('back').hidden = index === 0;
  el('next').textContent = index === items.length - 1 ? 'Get my verdict' : 'Next question';
  if (moveFocus) el('topic').focus();
}

function renderResult() {
  const correct = items.map((item, i) => item.correct === answers[i]);
  const score = correct.filter(Boolean).length;
  const followupsMet = items.every((item, i) => !item.followup || correct[i]);
  let verdict = 'No Hire';
  if (score >= 4 && followupsMet) verdict = 'Staff';
  else if (score >= 3) verdict = 'Senior';
  el('verdict').textContent = verdict;
  const firstMiss = items.find((item, i) => !correct[i]);
  el('summary').textContent = score + ' of ' + items.length + ' decisions supported. ' +
    (firstMiss ? 'For your next mock: ' + firstMiss.takeaway : 'Next, explain who owns the retry window and how you would test a reconnect during a fan-out burst.');
  el('review').replaceChildren();
  items.forEach((item, i) => {
    const detail = document.createElement('details');
    const heading = document.createElement('summary');
    heading.textContent = (correct[i] ? 'Met · ' : 'Revisit · ') + item.topic;
    detail.append(heading);
    const chosen = item.choices[answers[i]];
    const notes = ['Your answer: ' + chosen[0], chosen[1]];
    if (!correct[i]) notes.push('A stronger answer: ' + item.choices[item.correct][0], item.choices[item.correct][1]);
    for (const note of notes) {
      const paragraph = document.createElement('p');
      paragraph.textContent = note;
      detail.append(paragraph);
    }
    detail.open = !correct[i];
    el('review').append(detail);
  });
  el('question').hidden = true;
  el('result').hidden = false;
  el('verdict').focus();
}

el('question').addEventListener('change', event => {
  if (event.target.name === 'answer') answers[index] = Number(event.target.value);
});
el('question').addEventListener('submit', event => {
  event.preventDefault();
  if (answers[index] === null) return;
  if (index === items.length - 1) renderResult();
  else { index += 1; renderQuestion(); }
});
el('back').addEventListener('click', () => { index -= 1; renderQuestion(); });
el('restart').addEventListener('click', () => {
  answers.fill(null);
  index = 0;
  renderQuestion();
});
renderQuestion(false);
