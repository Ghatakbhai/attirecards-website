/* The rulebook, one chapter at a time. Used by the rulebook page (/rules) and by the Rules button inside the score tracker.
   The wording follows the printed rulebook. Change it here and both places change; then run build.mjs to refresh the /rules page. */
window.CLL = window.CLL || {};
CLL.chapters = [
  {k:'basics', t:'The basics', scene:'G'},
  {k:'scoring', t:'Scoring', scene:'win'},
  {k:'snake', t:'Snake draft', scene:'draft'},
  {k:'auction', t:'Auction', scene:'auction'},
  {k:'showdown', t:'Showdown', scene:'felt'},
  {k:'tournament', t:'Tournament', scene:'D'},
  {k:'tracker', t:'Score tracker', scene:'night'}
];
CLL.rulesHTML = function(k){
  const {img, pimg, PIT, BASE} = CLL;
  const li = a => a.map(x => `<li>${x}</li>`).join('');
  const box = (h, body, cls) => `<div class="panel ${cls||''}">${h ? `<h3>${h}</h3>` : ''}${body}</div>`;
  const ul = a => `<ul>${li(a)}</ul>`, ol = a => `<ol>${a.map(x => `<li><span>${x}</span></li>`).join('')}</ol>`;

  if(k==='basics') return `
    <p class="lead">Each over, play one batting card and one bowling card. Beat the lowest rating on the table to score.</p>
    ${box('In the box', `<dl class="count"><div><dt>18</dt><dd>batters</dd></div><div><dt>18</dt><dd>bowlers</dd></div><div><dt>6</dt><dd>allrounders</dd></div><div><dt>3</dt><dd>pitch cards</dd></div><div><dt>3</dt><dd>phase cards</dd></div></dl>`, 'wide')}
    ${box('How to read a card', `<p>Every player card has nine ratings. Find the <b>pitch</b> row, then the <b>phase</b> column. The number where they meet is the rating you score with. Try it:</p>
      <div class="read" data-p="0" data-h="0"><div class="readcard"><img src="${BASE}img/king.webp" width="496" height="701" alt="The King card with its nine ratings" decoding="async"><i class="ring" aria-hidden="true"></i></div>
      <p class="readout" aria-live="polite"><b>95</b><span>King, green pitch, powerplay</span></p>
      <div class="readctl"><div><p class="lab">Pitch</p><div class="seg">${['Green','Dusty','Flat'].map((x,i)=>`<button type="button" data-rp="${i}" aria-pressed="${i===0}">${x}</button>`).join('')}</div></div>
      <div><p class="lab">Phase</p><div class="seg">${['Powerplay','Middle','Death'].map((x,i)=>`<button type="button" data-rh="${i}" aria-pressed="${i===0}">${x}</button>`).join('')}</div></div></div></div>`, 'wide')}
    ${box('The 3 pitches', `<div class="pitches">${['G','D','F'].map(x=>`<div>${pimg(x)}<p class="cap"><b>${PIT[x].name}</b> ${PIT[x].note}</p></div>`).join('')}</div>`)}
    ${box('Overs and phases', `<table class="ph"><thead><tr><th scope="col"><span class="sr">Match</span></th><th scope="col"><i class="ph0"></i>Powerplay</th><th scope="col"><i class="ph1"></i>Middle</th><th scope="col"><i class="ph2"></i>Death</th></tr></thead><tbody><tr><th scope="row">3 overs</th><td>1</td><td>2</td><td>3</td></tr><tr><th scope="row">6 overs</th><td>1 and 2</td><td>3 and 4</td><td>5 and 6</td></tr></tbody></table>
      <p><b>3 overs</b> is a quick game: every card is used once. <b>6 overs</b> is the full game: every card can be used twice.</p>`)}
    ${box('Playing an over', `<p>Every player picks two cards, then everyone reveals together. The rest of your squad sits on the bench for that over.</p>${ul(['<b>Batting slot:</b> a batter, or an allrounder using batting ratings.','<b>Bowling slot:</b> a bowler, or an allrounder using bowling ratings.','One card can’t fill both slots in the same over.'])}`)}
    ${box('Allrounders are wildcards', `<div class="side">${img('SN')}<p>They fill whichever role is missing. In the batting slot they use their batting ratings. In the bowling slot they use their bowling ratings.</p></div>`)}`;

  if(k==='scoring') return `
    <p class="formula"><span>Your rating</span> <span>minus the lowest</span> <span>is your score.</span></p>
    ${box('How it works', ul(['Batting and bowling are scored separately, every over.','The lowest rating in a slot scores 0.','Everyone else scores the difference between their rating and that lowest rating.','If players tie for lowest, all of them score 0.','Add both slots to your running total. After the last over, the highest total wins.']))}
    ${box('An example', `<p>Green pitch, middle overs, batting slot:</p><div class="ex">${[['VK',96,13],['RS',87,4],['ShD',83,0]].map(([id,r,p])=>`<div>${img(id)}<b class="num">${r}</b><i class="num ${p?'':'zero'}">+${p}</i></div>`).join('')}</div><p>Gabbar has the lowest rating, 83, so he scores 0. King scores 96 – 83 = 13. Hitman scores 87 – 83 = 4.</p>`)}
    ${box('Level at the bottom', `<p>Four players, flat pitch, middle overs, batting slot:</p><div class="ex four">${[['ShD',83,0],['SN',83,0],['MSD',87,4],['ABD',96,13]].map(([id,r,p])=>`<div>${img(id)}<b class="num">${r}</b><i class="num ${p?'':'zero'}">+${p}</i></div>`).join('')}</div><p>Two cards share the lowest rating, 83. Both score 0. The others still count from 83: Thala scores 4 and ABD scores 13.</p>`)}
    ${box('Tips', ul(['Match your cards to the pitch and the phase.','You only need to beat the lowest.','Keep strong cards for the right moment.','Your allrounder can swing the game. Use it wisely.','Bench the card that is weakest in these conditions.']))}`;

  if(k==='snake') return `
    <p class="lead">Build your squad one card at a time, then play a match. For 2 to 6 players.</p>
    ${box('Set up', ul(['Choose 3 overs (each card used once) or 6 overs (each card used up to twice).','Decide the pick order.','Place one random pitch card face down. Nobody looks at it until the powerplay is over.']))}
    ${box('The draft', `<p>Take turns picking cards. The order turns around every round, so whoever picks last picks first in the next.</p>
      <svg class="snakeway" viewBox="0 0 320 172" role="img" aria-label="Round 1 goes from player 1 to 4, round 2 from 4 back to 1, round 3 from 1 to 4"><path pathLength="100" d="M26 30H284Q306 30 306 58T284 86H36Q14 86 14 114T36 142H290"/>${[[0,1],[1,-1],[2,1]].map(([r,d])=>`<path class="hd" d="M${147-d*5} ${21+r*56}L${147+d*5} ${30+r*56}L${147-d*5} ${39+r*56}"/>`).join('')}${[0,1,2].map(r=>[0,1,2,3].map(i=>`<g transform="translate(${30+i*76} ${10+r*56})"><rect width="30" height="40" rx="5" fill="${['#f08a1d','#c72a72','#1f74c9','#2f8f3e'][i]}"/><text x="15" y="28">${i+1}</text></g>`).join('')).join('')}</svg>
      ${ul(['Your squad is exactly 3 batters, 3 bowlers and 1 allrounder.','Once a type is full, you can’t draft another card of that type.','Keep going until everyone has 7 cards.'])}`)}
    ${box('The match', ol(['<b>Play the powerplay blind.</b> The pitch card stays face down.','<b>Flip the pitch card</b> at the start of over 3 in a 6-over match, or over 2 in a 3-over match.','Each over, everyone plays one batting card and one bowling card.','Reveal together and score each slot.','After the last over, the highest total wins.']))}
    ${box('Tips', ul(['Draft a few cards that are strong on all three pitches. The powerplay is blind.','Picking last in a round means picking first in the next. Plan two picks ahead.','Your allrounder can cover a weak batting or bowling over later.']))}`;

  if(k==='auction') return `
    <p class="lead">Get 7 random cards, sell the ones you don’t want, and outbid your friends for the ones you do. For 2 to 6 players.</p>
    ${box('How it goes', ol(['<b>Deal</b> 7 cards face down to every player.','<b>Flip one pitch card</b> before anyone keeps or discards.','<b>Keep 2 to 6 cards</b> and discard the rest. Each discard earns you 20 cash.','<b>Auction</b> all the discarded and undealt cards.','<b>Play the match,</b> 3 or 6 overs.']))}
    ${box('Keep and discard', ul(['Your squad can have at most 3 batters, 3 bowlers and 1 allrounder.','You can keep all 7 only if they already are 3 batters, 3 bowlers and 1 allrounder. Then you sit out the auction, with 0 cash.','All squads are public. Everyone can see who still needs what.']))}
    ${box('Bidding', ol(['Shuffle the discarded and undealt cards into one pool.','Turn over one card at a time.','Every card opens at 2. A single bidder still pays 2.','Each raise is at least 2 more than the top bid.','When nobody raises, the top bidder wins the card.']))}
    ${box('If something odd happens', ul(['You can’t bid on a type you are already full on.','If you can’t match the next bid, the previous top bidder wins.','If nobody can afford 2, the player who needs that type most gets it free: fewest cards first, then lowest cash.','If nobody bids, the card goes to the back of the pool and comes up again.','If it still gets no bids after a full round of the pool, the player who needs it most takes it for 2, or free if they have no cash.','Cards nobody can use are set aside for good.','The auction ends when every player has 7 cards.']))}
    ${box('Tips', ul(['You know the pitch before you discard. Sell weak cards and buy specialists.','Watch the other squads. If a rival is full on a type, you may win that type cheaply.','Sit out the auction only if you are truly happy with your 7 cards.']))}`;

  if(k==='showdown') return `
    <p class="lead">Two secret cards each. Raise, bluff or fold while the pitch and the phase are turned over. For 2 to 6 players.</p>
    ${box('What you need', `<p>All 42 player cards, the 3 pitch cards and the 3 phase cards. The <b>score tracker</b> keeps everyone’s points and says whose turn it is, so you need nothing else on the table.</p><p>Everyone starts with the same points, usually 1000. They are points in a game: play for fun, never for money.</p>`)}
    ${box('One hand', ol(['<b>Deal</b> 7 cards to every player. Secretly keep 2 and put 5 back. Shuffle every card nobody holds into one pool.','<b>Round 1.</b> Nobody knows the pitch or the phase yet.','<b>Flip the pitch card.</b> Everyone draws 2 from the pool, looks at all 4 and keeps the best 2. Then round 2.','<b>Flip the phase card.</b> No new cards. Then round 3.','<b>The last draw.</b> Draw 2 again, keep the best 2. Then round 4.','<b>Cards up.</b> The highest score wins all the points in the total.']))}
    ${box('Your turn', ul(['<b>Check:</b> stay in for free, if nobody has raised.','<b>Call:</b> put in as much as the last raise.','<b>Raise:</b> go higher. Everyone else has to answer.','<b>Fold:</b> give up the hand. What you put in stays in the total.','<b>All in:</b> put in everything you have left. You stay in until the cards go up.'])+`<p>If everyone else folds, you win the total without showing your cards.</p>`)}
    ${box('The score', `<p>Your batting rating <b>plus</b> your bowling rating, for the pitch and phase on the table. Dusty pitch, middle overs:</p>
      <div class="duel">${[['ABD','SN',95,96],['VK','RK',94,97]].map(([a,b,x,y])=>`<div><span>${img(a)}${img(b)}</span><p class="num">${x} + ${y} <b>${x+y}</b></p></div>`).join('')}</div><p>Both have 191, so they share the total.</p>`)}
    ${box('Good to know', ul(['An allrounder fills whichever slot gives the higher score.','Two batters or two bowlers score only half of the best single rating. Use the draws to fix it.','Level scores share the total. A leftover point goes to the first of them left of the dealer.','A player who is all in can still win the whole total.','Points that nobody matched go back to the player who put them in.']))}
    ${box('Who starts', ul(['Before round 1, the player left of the dealer opens with 10 points and the next one with 20. With 2 players, the dealer opens with 10.','Round 1 starts with the player after those two. The later rounds start left of the dealer.','After every hand, the deal moves one player to the left.']))}
    ${box('Tips', ul(['Keep one batting and one bowling card. An allrounder fits either way.','Two allrounders are the best pair to hold.','The bluff is in the raise, not in the cards. Someone who checks first and raises after a flip has found a strong card, or wants you to think so.']))}`;

  if(k==='tournament') return `
    <p class="lead">Six players, two groups, one champion. One auction for everybody, 12 group matches, then the final.</p>
    ${box('How it goes', ol(['<b>Draw two groups</b> of 3 players.','<b>Give everyone a home pitch.</b> Each group has one green, one dusty and one flat. All six are known before the auction.','<b>Keep, discard and auction</b> as in the auction game, all 6 players together. Your squad then stays the same for the whole tournament.','<b>Play the group matches.</b>','<b>Play the final:</b> the best of each group meet.']))}
    ${box('Group matches', ul(['You meet both rivals twice: once on your pitch, once on theirs. That is 4 matches each.','Every match is one against one, 3 overs, on the home player’s pitch.','Each card can be used once in a match, so one stays on the bench. For the next match you have all 7 again.','Score as always: your rating minus the lowest.'])+`<div class="fixt" aria-label="Order of the matches in a group, home player first">${['GD','FG','DF','GF','DG','FD'].map((x,i)=>`<span><small class="num">${i+1}</small><i class="pchip ${x[0]}">${PIT[x[0]].name}</i> v <i class="pchip ${x[1]}">${PIT[x[1]].name}</i></span>`).join('')}</div><p class="hint">The six matches of a group. The home player comes first.</p>`)}
    ${box('The table', `<dl class="count"><div><dt>2</dt><dd>for a win</dd></div><div><dt>1</dt><dd>for a tie</dd></div><div><dt>0</dt><dd>for a loss</dd></div></dl><p>If players are level on points, look at this, in order:</p>${ol(['Net score: all you scored minus all that was scored against you.','Total score.','The score in the matches between them.','The order of the players at the start.'])}`)}
    ${box('The final', `<p>The two finalists choose together:</p>${ul(['<b>One match.</b> Shuffle the pitch cards and draw one. If it ends level, the better group finish wins.','<b>Three matches.</b> One on each pitch, in random order. Most wins takes it. If it is 1–1 with a tie, the higher score over all three matches wins.'])}`)}
    ${box('Tips', ul(['Two of your 4 matches are on your home pitch. Buy for it first.','Then look at your rivals’ pitches. You play one match on each of them.','Net score decides close groups, so every point counts, even in a match you lose.']))}`;

  return `
    <p class="lead">Play with the real cards. The tracker reads the ratings, finds the lowest, adds the points and names the winner.</p>
    ${box('Snake draft and auction', ol(['Add the players and choose 3 or 6 overs.','<b>Tap the cards:</b> log each pick or sale once. Every over, tap the two cards each player put down.','<b>Type ratings:</b> no card logging. Read both ratings off the cards and type them in.','In a snake draft the powerplay overs stay locked until you flip the pitch card. Then their scores appear.','Made a mistake? Tap any over to go back and fix it. The totals update at once.']))}
    ${box('Showdown', ul(['Pass the phone around, or let one player tap for everybody.','It says whose turn it is and keeps all the points.','At the end, tap the 2 cards everyone shows, or just tap who won.','Every step has an Undo.']))}
    ${box('Tournament', ul(['<b>Full:</b> run the auction, tap every card, get the tables and the player of the tournament.','<b>Quick:</b> type only the score of each match. The tracker keeps the tables and the final.']))}
    ${box('Player of the match', `<p>When the match ends, the card that earned the most points for its owner wins Player of the match. If two cards are level, the one in the winning squad gets it.</p>`)}
    ${box('Your scores', ul(['Everything saves on this phone. Close the page and come back any time.','Finished games are listed on the home screen.','Send the result to WhatsApp from the last screen.']))}`;
};

/* the card you can try the ratings on */
(function(){
  const X = [38.4, 59.8, 80.5], Y = [77.2, 83.3, 89.4];
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-rp],[data-rh]'); if(!b) return;
    const r = b.closest('.read');
    if(b.dataset.rp) r.dataset.p = b.dataset.rp; else r.dataset.h = b.dataset.rh;
    const p = +r.dataset.p, h = +r.dataset.h, king = CLL.CARDS[0];
    r.querySelectorAll('[data-rp]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.rp === p));
    r.querySelectorAll('[data-rh]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.rh === h));
    r.querySelector('.readout b').textContent = king.bat[p][h];
    r.querySelector('.readout span').textContent = `King, ${['green','dusty','flat'][p]} pitch, ${['powerplay','middle overs','death overs'][h]}`;
    const g = r.querySelector('.ring'); g.style.left = X[h] + '%'; g.style.top = Y[p] + '%';
  });
})();
