// Every word on the page lives here, so a translator needs only this file.
// {name} is replaced with a person's name.
export default {
  title: 'Really them?',
  back: 'Back', now: 'It’s happening now, or just did', close: 'Close',
  open: {
    p: ['A scam can copy a voice now, or your bank’s letter, or a face on a video call.', 'One small habit doesn’t depend on spotting the fake. Learn it together in a few minutes.'],
    go: 'Show us',
    small: 'Free. No account. What you write stays on this device.',
  },
  ready: {
    h: 'First, a pretend call',
    p: ['It’s only a picture and a few words. Nobody will speak, and your phone won’t really ring.', 'If a call like this has happened to you, you may want to skip it.'],
    go: 'Start the pretend call', skip: 'Skip it', sound: 'Play a soft ring',
  },
  tag: 'Pretend call',
  ring: { h: 'Your phone rings', p: ['The screen says it’s someone you love.'], go: 'Pick it up' },
  voice: {
    h: 'It sounds just like them', p: ['They’re upset. They need money right now, and they ask you not to tell anyone.'],
    go: 'Hang up', but: 'But what if it’s real?', answer: 'Then you’ll know in a minute, because you’re about to ring them yourself.',
  },
  quiet: {
    h: 'Quiet again', p: ['That call came down a wire, and you couldn’t see who was at the other end. The name on the screen can be faked too.'],
    go: 'Ring them back', note: 'On the number you already have. Never one the caller gives you.',
  },
  travel: { h: 'Ringing the number you already have' },
  home: {
    h: 'There they are', p: ['At home, with the kettle on. They never rang you.', 'Anyone can ring you. When you ring them, you choose where it goes.'],
    go: 'Make our plan',
  },
  who: {
    h: 'Whose voice would you act on without thinking?', p: ['Write them down. Your children, your parents, your best friend. Up to five.'],
    name: 'Name', number: 'Their number, if you like', hint: 'Copy it from your contacts, never from a message.', why: 'With the number, you can ring them from your plan.',
    bad: 'That doesn’t look like a phone number. Fix it, or leave it empty and ring them from your contacts.', add: 'Add them', another: 'Add another', pick: 'Choose from contacts', remove: 'Remove {name}', go: 'Next', full: 'That’s five. Plenty.', need: 'Write one name first.',
  },
  other: {
    h: 'If they don’t answer, who would know?', p: ['Someone who usually knows where everybody is. Ring them next.'],
    name: 'Name', number: 'Their number, if you like', go: 'Next', skip: 'We’ll decide later',
  },
  ask: {
    h: 'And if you can’t hang up, ask one question', p: ['Ask about the last time you were together. The answer changes every time you meet, so there’s nothing to memorise.'],
    choices: ['What did we eat last time we were together?', 'What did we laugh about last time?', 'Who was there last time, and who was late?'],
    own: 'Or write your own question', warn: 'Write only the question. Keep the answer in your heads.',
    more: 'What about a secret family word?',
    moreText: ['You can have one, and the FBI suggests it. Say it face to face and don’t send it in a message.', 'But people forget. When Google studied security questions, about 4 in 10 of its US users couldn’t remember their own answer. Ringing back needs no memory, so it comes first.', 'And a right answer isn’t a yes. Ring back before any money moves.'],
    go: 'Next', skip: 'Skip this',
  },
  never: {
    h: 'Read these out loud', p: ['Tap each one when everybody agrees.'],
    list: ['We hang up and ring back. Nobody gets offended.', 'We never send money because a call told us to hurry.', 'We never read out a code or show a caller our screen.', 'If one of us gets caught, we say so straight away. Nobody gets told off.'],
    go: 'We agree', left: 'Tap all four to agree',
  },
  tryit: {
    h: 'Now try it once, for real', p: ['Ring {name} on the number you already have. Say “I’m just trying our plan.”', 'Doing it once on a good day makes it familiar on a bad one.'],
    call: 'Ring {name}', go: 'We did it', skip: 'We’ll do it later',
  },
  keep: {
    h: 'Our plan', lead: 'If a call wants money, a code or a secret',
    s1: 'Hang up.', s2: 'Ring the real person, on the number you already have.', s3: 'No answer? Ring {name}.', s3none: 'No answer? Ring someone else who’d know.', wait: 'Send nothing until you reach someone.', s4: 'Can’t hang up? Ask', after: 'Whatever they answer, ring back first.',
    promise: 'We promised', print: 'Print it for the fridge', picture: 'Make a picture to send', pictureNote: 'The picture has only the habit on it, with no names, numbers or question.',
    note: 'Some phones and tablets clear pages like this one after a week or so, so put it on paper too. Copying it by hand is fine. Don’t post a photo of it.',
    where: 'It’s saved only in this browser. Anyone who can open this device can read it.',
    change: 'Change it', erase: 'Erase it', sure: 'Erase the plan from this device?', yes: 'Yes, erase it', no: 'Keep it',
    call: 'Ring {name}', byHand: 'Find {name} in your contacts', unsaved: 'This browser won’t save it. Print it or copy it down before you close the page.', sources: 'Where this advice comes from',
  },
  help: {
    h: 'Hang up now', how: 'Press the red button, or put the phone down. This page can’t do it for you.', p: ['If it’s a message, stop replying. You don’t have to be polite, and you don’t have to explain.', 'Did you let them into your phone or computer, or show them your screen? Restart it, which should cut them off, then ring the number on your bank card, from another phone if you can. Don’t open your bank’s app until you’ve deleted any app they had you install.'],
    then: 'Then', s: ['Ring the real person, or your bank. Find the number in your contacts or on your bank card. Don’t ring back from the call list, and don’t use a number this caller gave you.', 'No answer? Ring someone else you trust and tell them. Send nothing until you reach someone.'],
    land: 'On a landline, use a different phone. Some callers can hold the line open. Only have that one? Ring someone you know first. If you can’t reach them, wait 15 minutes.',
    jump: 'I already paid, or gave a code',
    paidH: 'Already paid, or gave a code?', paid: ['Ring your bank now, on the number on the back of your card. Ask them to stop the payment and lock your account. On a landline, use a different phone.', 'Paid with gift cards? Ring the company named on the card now too, and keep the card and the receipt.', 'Then report it. It happens to careful people, and telling someone quickly helps.'],
    danger: 'If someone is in danger, ring your local emergency number.', where: 'Where are you?', call: 'Ring {name}', done: 'I’m all right now',
  },
  places: [
    ['Canada', [['Canadian Anti-Fraud Centre', '1-888-495-8501', 'tel:+18884958501', 'Monday to Friday, 10 am to 4:45 pm Eastern. Closed on holidays.'], ['Report online', 'reportcyberandfraud.canada.ca', 'https://reportcyberandfraud.canada.ca/']]],
    ['United States', [['National Elder Fraud Hotline', '833-372-8311', 'tel:+18333728311', 'For fraud against anyone 60 or older. Free. Monday to Friday, 10 am to 6 pm Eastern. Closed on some holidays.'], ['Federal Trade Commission', 'ReportFraud.ftc.gov', 'https://reportfraud.ftc.gov/'], ['FBI, for crime online', 'ic3.gov', 'https://www.ic3.gov/']]],
    ['United Kingdom', [['Your bank, through one safe number', '159', 'tel:159', 'Works for most UK banks'], ['Report Fraud', '0300 123 2040', 'tel:+443001232040', 'England, Wales and Northern Ireland. Monday to Friday, 8 am to 8 pm. In Scotland, ring the police on 101 instead.'], ['Report online', 'reportfraud.police.uk', 'https://www.reportfraud.police.uk/']]],
    ['India', [['National cybercrime helpline', '1930', 'tel:1930', 'Ring as soon as you can'], ['Report online', 'cybercrime.gov.in', 'https://www.cybercrime.gov.in/']]],
    ['Somewhere else', [['Your bank first, then your local police', '', '', 'Look their number up yourself. Don’t use one from the message.']]],
  ],
  sources: {
    h: 'Where this comes from',
    list: [
      ['Hang up and call the person on a number you already have. Fraud agencies recommend this. We found no study that measured how often it stops a scam.', 'Canadian Anti-Fraud Centre', 'https://antifraudcentre-centreantifraude.ca/scams-fraudes/emergency-urgence-eng.htm'],
      ['Let someone into your computer? Shut it down or restart it, which should cut them off.', 'California Attorney General', 'https://oag.ca.gov/consumers/general/tech-support-scams'],
      ['Can’t hang up? Ask something only the real person would know.', 'US Federal Trade Commission', 'https://consumer.ftc.gov/articles/scammers-use-fake-emergencies-steal-your-money'],
      ['Agree on a secret word with your family.', 'FBI', 'https://www.ic3.gov/PSA/2024/PSA241203'],
      ['Listeners took a copied voice for the real person about 80% of the time. These were strangers’ voices, not family.', 'Barrington, Cooper and Farid, 2025', 'https://arxiv.org/abs/2410.03791'],
      ['People who had been cheated before were warned about one kind of scam. Four weeks later, fewer of them said a clear yes to a pretend call about a different one. By then, a warning about the very same scam no longer showed a clear effect. That study tested a warning, not this habit.', 'Scheibe and others, 2014', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4199235/'],
      ['Practice helped people spot fake emails without trusting real ones less, but it faded within weeks, and it showed no clear effect on texts or letters. Come back to the plan now and then.', 'Study of over 4,000 US adults, 2022', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9786522/'],
      ['About 4 in 10 US users couldn’t recall their secret answers.', 'Google, 2015', 'https://research.google/pubs/secrets-lies-and-account-recovery-lessons-from-the-use-of-personal-knowledge-questions-at-google/'],
    ],
    note: 'Nobody has tested this page itself yet. We think it will help. We can’t promise it will. Checked 24 December 2026.',
  },
  print: { h: 'If a call wants money, a code or a secret', foot: 'Write only the question here. Keep the answer in your heads.', people: 'Ring them on', other: 'No answer? Ring', ask: 'Can’t hang up? Ask' },
  picture: { a: 'Hang up.', b: 'Ring back on the number', c: 'you already have.', d: 'Even if it sounds just like me.' },
}
