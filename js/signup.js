// The sign-up card, shared by index.html and invite.html (moved out of index.html 2026-12-11 so the
// invite page opens the SAME form, not a copy). Loaded as a plain <script src> at the end of <body>:
// it adds the card's markup to the page, then wires it. Styles: css/signup.css.
//
// The questions live in MARKUP below: edit them here, once, for every page.
(function(){
  if (document.getElementById('waitlistOverlay')) return;
  const MARKUP = String.raw`
<div class="co-bg" id="waitlistOverlay" role="dialog" aria-modal="true" aria-label="Sign up for cued" aria-hidden="true">
  <div class="co-sheet" role="document">
   <div class="co-main">
    <div class="co-handle"></div>
    <div class="co-head">
      <div class="co-head-info">
        <!-- the mascot strikes a pose per screen (data-pose on each .fo-page); the later ones load when the card first opens -->
        <div class="co-avatar pose" aria-hidden="true"><img class="on" data-pose="face" src="assets/mascot/v2/cued-face-256.webp" alt="" width="56" height="56"><img data-pose="ball" data-src="assets/mascot/v2/cued-ball.webp" alt=""><img data-pose="sets" data-src="assets/mascot/v2/cued-sets.webp" alt=""><img data-pose="week" data-src="assets/mascot/v2/cued-week.webp" alt=""><img data-pose="dinner" data-src="assets/mascot/v2/cued-dinner.webp" alt=""><img data-pose="lock" data-src="assets/mascot/v2/cued-lock.webp" alt=""></div>
        <div>
          <div class="co-head-name">sign up</div>
          <div class="co-head-sub"><span class="co-head-inv"></span>about a minute.<span class="co-head-sub2"> nothing to download.</span></div>
        </div>
      </div>
      <button type="button" class="co-close" id="waitlistClose" aria-label="Close">✕</button>
    </div>
    <div class="co-progress" aria-hidden="true"><i id="coProgress"></i></div>
    <!-- phones: the preview's latest line as one small coach bubble (the full preview phone is desktop's) -->
    <div class="co-peek" id="coPeek" aria-hidden="true"><span></span></div>
    <div class="co-msgs" id="coMsgs">
      <form class="fo" id="coForm" novalidate>
        <!-- Six short screens (.fo-page), one shown at a time; every question on the current screen is open.
             2026-11-27 (the founder's table): injuries, current routine, food
             situation, wake + sleep and activity joined the form so the coach stops asking them over text,
             and "how many days" became WHICH days. Steps and current intake stay a text conversation. -->
        <div class="fo-sec fo-page" data-pose="face" data-status="getting to know you…">
          <h3 class="fo-sec-h">about you</h3>
          <div class="fo-field" data-f="name">
            <div class="fo-q" id="foQ-name"><span class="fo-qt">full name</span></div>
            <div class="fo-a" id="foA-name" role="region" aria-labelledby="foQ-name"><div class="fo-ai"><div class="fo-body">
            <input class="fo-in" id="foName" name="name" type="text" placeholder="first and last" autocomplete="name" enterkeyhint="next">
            <div class="fo-hint">what should i call you?</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="phone">
            <div class="fo-q" id="foQ-phone"><span class="fo-qt">your number <small>that's where i'll text you</small></span></div>
            <div class="fo-a" id="foA-phone" role="region" aria-labelledby="foQ-phone"><div class="fo-ai"><div class="fo-body">
            <input class="fo-in" id="foPhone" name="phone" type="tel" placeholder="(510) 555-1234" inputmode="tel" autocomplete="tel" enterkeyhint="next">
            <div class="fo-hint">that's not a 10-digit US number</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="occupation">
            <div class="fo-q" id="foQ-occupation"><span class="fo-qt">occupation?</span></div>
            <div class="fo-a" id="foA-occupation" role="region" aria-labelledby="foQ-occupation"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="radiogroup" aria-labelledby="foQ-occupation" data-stay="1">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="student">student</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="working">i work</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="both">both</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="other">something else</button>
            </div>
            <div class="fo-sub school"><label class="fo-sub-l" for="foSchool">which school?</label><input class="fo-in" id="foSchool" name="school" type="text" autocomplete="organization" placeholder="e.g. uc berkeley" enterkeyhint="next"></div>
            <div class="fo-sub job"><label class="fo-sub-l" for="foJob">what kind of work?</label><input class="fo-in" id="foJob" name="job" type="text" autocomplete="organization-title" placeholder="e.g. nurse, software, retail" enterkeyhint="next"></div>
            <div class="fo-hint">pick one</div>
            </div></div></div>
          </div>
        </div>
        <div class="fo-sec fo-page" data-pose="ball" data-status="doing the math…" hidden>
          <h3 class="fo-sec-h">a bit about you</h3>
          <p class="fo-sec-note">this is what your targets and first workout are built from.</p>
          <div class="fo-field short" data-f="age">
            <div class="fo-q" id="foQ-age"><span class="fo-qt">age</span></div>
            <div class="fo-a" id="foA-age" role="region" aria-labelledby="foQ-age"><div class="fo-ai"><div class="fo-body">
            <input class="fo-in fo-num" id="foAge" name="age" type="text" placeholder="20" inputmode="numeric" autocomplete="off" maxlength="3" enterkeyhint="next">
            <div class="fo-hint">just the number</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="gender">
            <div class="fo-q" id="foQ-gender"><span class="fo-qt">gender</span></div>
            <div class="fo-a" id="foA-gender" role="region" aria-labelledby="foQ-gender"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="radiogroup">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="male">male</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="female">female</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="non_binary">non-binary</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="prefer_not_to_say">rather not say</button>
            </div>
            <div class="fo-hint">pick one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="stats">
            <div class="fo-q" id="foQ-stats"><span class="fo-qt">height &amp; weight <small>estimate is fine</small></span></div>
            <div class="fo-a" id="foA-stats" role="region" aria-labelledby="foQ-stats"><div class="fo-ai"><div class="fo-body">
            <div class="fo-tools"><span class="co-units" role="radiogroup" aria-label="units">
                <button type="button" class="co-unit sel" role="radio" aria-checked="true" data-metric="0">ft / lb</button>
                <button type="button" class="co-unit" role="radio" aria-checked="false" data-metric="1">cm / kg</button>
              </span></div>
            <div class="fo-row fo-us">
              <input class="fo-in fo-num" data-k="ft" type="text" inputmode="decimal" autocomplete="off" maxlength="1" placeholder="ft" aria-label="height, feet" enterkeyhint="next">
              <input class="fo-in fo-num" data-k="in" type="text" inputmode="decimal" autocomplete="off" maxlength="2" placeholder="in" aria-label="height, inches" enterkeyhint="next">
              <input class="fo-in fo-num" data-k="lbs" type="text" inputmode="decimal" autocomplete="off" maxlength="5" placeholder="weight (lbs)" aria-label="weight, pounds" enterkeyhint="next">
            </div>
            <div class="fo-row fo-metric">
              <input class="fo-in fo-num" data-k="cm" type="text" inputmode="decimal" autocomplete="off" maxlength="3" placeholder="height (cm)" aria-label="height, centimetres" enterkeyhint="next">
              <input class="fo-in fo-num" data-k="kg" type="text" inputmode="decimal" autocomplete="off" maxlength="5" placeholder="weight (kg)" aria-label="weight, kilograms" enterkeyhint="next">
            </div>
            <div class="fo-hint">a height and a weight — estimate is fine</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="activity">
            <div class="fo-q" id="foQ-activity"><span class="fo-qt">how active is your day outside the gym?</span></div>
            <div class="fo-a" id="foA-activity" role="region" aria-labelledby="foQ-activity"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="radiogroup" aria-labelledby="foQ-activity">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="sitting">mostly sitting</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="walking">some walking</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="feet">on my feet</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="physical">physical job or sport</button>
            </div>
            <div class="fo-hint">pick one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="obstacle">
            <div class="fo-q" id="foQ-obstacle"><span class="fo-qt">what gets in the way most?</span></div>
            <div class="fo-a" id="foA-obstacle" role="region" aria-labelledby="foQ-obstacle"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="radiogroup">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="consistency">consistency</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="nutrition">nutrition</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="knowledge">knowing what to do</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="time">time</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="motivation">motivation</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="injuries">injuries</button>
            </div>
            <div class="fo-hint">pick one</div>
            </div></div></div>
          </div>
        </div>
        <div class="fo-sec fo-page" data-pose="sets" data-status="building your plan…" hidden>
          <h3 class="fo-sec-h">your training</h3>
          <div class="fo-field" data-f="goals">
            <div class="fo-q" id="foQ-goals"><span class="fo-qt">what are you training for? <small>pick all that apply</small></span></div>
            <div class="fo-a" id="foA-goals" role="region" aria-labelledby="foQ-goals"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="group" data-multi="1">
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="fat_loss">lose fat</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="muscle_building">build muscle</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="strength">get stronger</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="general_fitness">general fitness</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="endurance">endurance</button>
            </div>
            <div class="fo-hint">pick at least one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="experience">
            <div class="fo-q" id="foQ-experience"><span class="fo-qt">how long have you been training?</span></div>
            <div class="fo-a" id="foA-experience" role="region" aria-labelledby="foQ-experience"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="radiogroup">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="none">just starting</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="beginner">under 6 months</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="intermediate">6 months – 2 years</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="advanced">2+ years</button>
            </div>
            <div class="fo-hint">pick one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="routine">
            <div class="fo-q" id="foQ-routine"><span class="fo-qt">do you follow a routine already?</span></div>
            <div class="fo-a" id="foA-routine" role="region" aria-labelledby="foQ-routine"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="radiogroup" aria-labelledby="foQ-routine">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="ppl">push / pull / legs</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="upper_lower">upper / lower</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="full_body">full body</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="bro_split">one body part a day</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="custom">my own thing</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="none">no, build me one</button>
            </div>
            <div class="fo-hint">pick one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="equipment">
            <div class="fo-q" id="foQ-equipment"><span class="fo-qt">what do you have access to?</span></div>
            <div class="fo-a" id="foA-equipment" role="region" aria-labelledby="foQ-equipment"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="radiogroup">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="full_gym">full gym</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="limited_gym">limited gym</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="home_gym">home gym</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="bodyweight">bodyweight only</button>
            </div>
            <div class="fo-hint">pick one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="injuries">
            <div class="fo-q" id="foQ-injuries"><span class="fo-qt">any injuries or limits? <small>pick all that apply</small></span></div>
            <div class="fo-a" id="foA-injuries" role="region" aria-labelledby="foQ-injuries"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="group" data-multi="1" aria-labelledby="foQ-injuries">
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="none">none</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="shoulder">shoulder</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="back">lower back</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="knee">knee</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="wrist">wrist or elbow</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="hip">hip</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="ankle">ankle</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="other">something else</button>
            </div>
            <div class="fo-sub note"><label class="fo-sub-l" for="foInjNote">anything i should know? <span>(optional)</span></label><input class="fo-in" id="foInjNote" name="injuries_note" type="text" autocomplete="off" placeholder="e.g. left knee, no deep squats" enterkeyhint="next"></div>
            <div class="fo-hint">pick one — "none" counts. for "something else", say what</div>
            </div></div></div>
          </div>
        </div>
        <div class="fo-sec fo-page" data-pose="week" data-status="planning your week…" hidden>
          <h3 class="fo-sec-h">your week</h3>
          <div class="fo-field" data-f="days">
            <div class="fo-q" id="foQ-days"><span class="fo-qt">which days can you realistically train? <small>pick all that apply</small></span></div>
            <div class="fo-a" id="foA-days" role="region" aria-labelledby="foQ-days"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips even" role="group" data-multi="1" aria-labelledby="foQ-days">
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="mon">mon</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="tue">tue</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="wed">wed</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="thu">thu</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="fri">fri</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="sat">sat</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="sun">sun</button>
            </div>
            <div class="fo-hint">pick at least one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="time">
            <div class="fo-q" id="foQ-time"><span class="fo-qt">when do you usually get to it? <small>pick all that apply</small></span></div>
            <div class="fo-a" id="foA-time" role="region" aria-labelledby="foQ-time"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips even" role="group" data-multi="1">
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="morning">mornings</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="afternoon">afternoons</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="evening">evenings</button>
            </div>
            <div class="fo-hint">pick at least one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="sleep">
            <div class="fo-q" id="foQ-sleep"><span class="fo-qt">when are you up, and when do you crash? <small>roughly</small></span></div>
            <div class="fo-a" id="foA-sleep" role="region" aria-labelledby="foQ-sleep"><div class="fo-ai"><div class="fo-body">
            <span class="fo-sub-l" id="foWakeL">up around</span>
            <div class="fo-chips even" role="radiogroup" aria-labelledby="foWakeL" data-g="wake">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="06:00">before 7</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="08:00">7 – 9</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="10:00">9 – 11</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="12:00">after 11</button>
            </div>
            <span class="fo-sub-l fo-sub-l2" id="foSleepL">asleep around</span>
            <div class="fo-chips even" role="radiogroup" aria-labelledby="foSleepL" data-g="sleep">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="21:30">before 10</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="23:00">10 – 12</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="01:00">12 – 2</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="03:00">after 2</button>
            </div>
            <div class="fo-hint">pick one of each</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="apps">
            <div class="fo-q" id="foQ-apps"><span class="fo-qt">track anything already? <small>pick all that apply</small></span></div>
            <div class="fo-a" id="foA-apps" role="region" aria-labelledby="foQ-apps"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="group" data-multi="1">
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="none">nothing yet</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="apple_watch">apple watch</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="fitbit">fitbit / google</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="garmin">garmin</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="whoop">whoop</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="oura">oura</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="strava">strava</button>
              <button type="button" class="fo-chip" role="checkbox" aria-checked="false" data-v="myfitnesspal">myfitnesspal</button>
            </div>
            <div class="fo-hint">pick at least one — "nothing yet" counts</div>
            </div></div></div>
          </div>
        </div>
        <div class="fo-sec fo-page" data-pose="dinner" data-status="planning your plate…" hidden>
          <h3 class="fo-sec-h">your food</h3>
          <div class="fo-field" data-f="cooking">
            <div class="fo-q" id="foQ-cooking"><span class="fo-qt">where does most of your food come from?</span></div>
            <div class="fo-a" id="foA-cooking" role="region" aria-labelledby="foQ-cooking"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="radiogroup" aria-labelledby="foQ-cooking">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="cook_myself">i cook</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="dining_hall">dining hall</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="mostly_eat_out">eating out</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="mix">a mix</button>
            </div>
            <div class="fo-hint">pick one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="diet">
            <div class="fo-q" id="foQ-diet"><span class="fo-qt">how do you eat?</span></div>
            <div class="fo-a" id="foA-diet" role="region" aria-labelledby="foQ-diet"><div class="fo-ai"><div class="fo-body">
            <div class="fo-chips" role="radiogroup">
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="omnivore">no restrictions</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="vegetarian">vegetarian</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="vegan">vegan</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="pescatarian">pescatarian</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="halal">halal</button>
              <button type="button" class="fo-chip" role="radio" aria-checked="false" data-v="kosher">kosher</button>
            </div>
            <div class="fo-hint">pick one</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="restrictions">
            <div class="fo-q" id="foQ-restrictions"><span class="fo-qt">allergies, or foods you just won't eat <small>optional</small></span></div>
            <div class="fo-a" id="foA-restrictions" role="region" aria-labelledby="foQ-restrictions"><div class="fo-ai"><div class="fo-body">
            <input class="fo-in" id="foRestr" name="restrictions" type="text" placeholder="e.g. peanuts, mushrooms" autocomplete="off" enterkeyhint="next">
            </div></div></div>
          </div>
        </div>
        <div class="fo-sec fo-page opt" data-pose="lock" data-status="ready when you are…" hidden>
          <h3 class="fo-sec-h">last things <small>optional</small></h3>
          <div class="fo-field" data-f="email">
            <div class="fo-q" id="foQ-email"><span class="fo-qt">gmail <small>optional — for google calendar or fitbit later</small></span></div>
            <div class="fo-a" id="foA-email" role="region" aria-labelledby="foQ-email"><div class="fo-ai"><div class="fo-body">
            <input class="fo-in" id="foEmail" name="email" type="email" placeholder="you@gmail.com" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" enterkeyhint="next">
            <div class="fo-hint">that email doesn't look right — fix it or leave it blank</div>
            </div></div></div>
          </div>
          <div class="fo-field" data-f="referral">
            <div class="fo-q" id="foQ-referral"><span class="fo-qt">a friend's referral code <small>optional — they get the credit</small></span></div>
            <div class="fo-a" id="foA-referral" role="region" aria-labelledby="foQ-referral"><div class="fo-ai"><div class="fo-body">
            <input class="fo-in" id="foRef" name="referral_code" type="text" placeholder="Alex1234" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done">
            </div></div></div>
          </div>
        </div>
      </form>
    </div>
    <div class="co-input-area" id="coInputArea">
      <div class="fo-consent-row" data-f="consent">
        <button type="button" class="fo-consent" role="checkbox" aria-checked="false"><i aria-hidden="true"></i><span>by joining you agree to get recurring automated texts from cued — workouts, meals, check-ins. 5–8 msgs/day, msg &amp; data rates may apply, reply STOP to cancel or HELP for help. <a href="terms.html" target="_blank" rel="noopener">terms</a> · <a href="privacy.html" target="_blank" rel="noopener">privacy</a></span></button>
        <div class="fo-hint">i need a yes here before i can text you</div>
      </div>
      <div class="fo-err" id="coErr" role="alert"></div>
      <div class="fo-nav">
        <button type="button" class="fo-back" id="coBack">back</button>
        <div class="fo-steps" id="coSteps" role="group" aria-label="steps"></div>
        <button type="button" class="co-confirm" id="coNext">next</button>
        <button type="button" class="co-confirm" id="coSubmit">sign up</button>
      </div>
    </div>
   </div>
   <!-- The live preview (desktop): the conversations' phone, filling in from the answers as they are given —
        what cued will say back. Built by the form script from the fields; nothing here is sent anywhere. -->
   <aside class="co-preview" id="coPreview" aria-hidden="true">
     <div class="pv-phone">
       <div class="pv-head">
         <div class="pv-ava pose"><img class="on" data-pose="face" src="assets/mascot/v2/cued-face-256.webp" alt="" width="60" height="60"><img data-pose="ball" data-src="assets/mascot/v2/cued-ball.webp" alt=""><img data-pose="sets" data-src="assets/mascot/v2/cued-sets.webp" alt=""><img data-pose="week" data-src="assets/mascot/v2/cued-week.webp" alt=""><img data-pose="dinner" data-src="assets/mascot/v2/cued-dinner.webp" alt=""><img data-pose="lock" data-src="assets/mascot/v2/cued-lock.webp" alt=""></div>
         <div class="pv-id"><b>cued</b><span id="pvStatus">getting to know you…</span></div>
       </div>
       <div class="pv-screen"><div class="pv-thread" id="pvThread"></div></div>
       <div class="pv-compose"><i></i><span>iMessage</span></div>
     </div>
     <p class="pv-note">your first texts from cued. they fill in as you answer.</p>
   </aside>
  </div>
</div>
`;
  // Where it sat when it was written into index.html: after the page's content, before its scripts.
  const first = document.querySelector('body > script');
  if (first) first.insertAdjacentHTML('beforebegin', MARKUP); else document.body.insertAdjacentHTML('beforeend', MARKUP);
})();

// === Sign-up — the form ===
// Every CTA calls open(source) → window.openWaitlist (the names keep the
// waitlist wording). Since 2026-11-14 this is a plain form, not the chat the
// root page runs — same questions, same payload, one submit. It posts to
// /waitlist (the route name is historical). LIVE since 2026-10-15: the backend
// creates a live account, provisions their iMessage line and returns
// `imessage_link` + `live: true` + `hook_deferred`. With a link the coach's
// first text WAITS for the one tap that opens the line ("text me on iMessage"
// → Messages pre-addressed with "hey cued"; their send gets the coach's first
// text back, blue) or "i don't have an iPhone" → /signup/channel sends it by
// SMS now; without a link it's already on its way. An older backend (no `live`
// in the response) still means the waitlist, and the success copy says so.
// Payload keeps the original waitlist keys
//   { name, phone, email, source, ts, timezone, active:false, status:'waitlist' }
// and adds
//   { full_name, age, gender, goal:[…], biggest_obstacle, experience, equipment, sms_consent:true }
// and, since 2026-10-01 (backend #155), the objective stats:
//   { height_cm, weight_kg } or { height_ft, height_in, weight_lbs },
//   workout_days (2–6), workout_time (morning|afternoon|evening — the first pick),
//   workout_times ([…] of those when they picked more than one; since 2026-10-09),
//   diet, restrictions (optional free text), existing_tools:[…] }
// and, since 2026-10-27, the friend's referral code: { referral_code } — the
// backend credits the friend when it matches and the success screen says so.
// — `name` is the FIRST name (it's what the coach's hook and prompts inject);
// the full name rides along in `full_name` for the admin side only.
// Phone is validated as a 10-digit US number before it's accepted (the backend
// is strict too). Never run this against the real backend in tests.
//
// A page can steer the card through window.cuedSignup. Set before this script loads, all optional:
//   invite     {code, inviter}     a friend's invite (invite.html): see setInvite below
//   onSuccess  (result) => true    the page shows its own finish instead of the card's; return true to take it.
//                                  result = {state: 'live'|'exists'|'waitlist'|'waitlist-exists', first, link, title, text, referral}
//   onClose    ()                  the card was closed
// This script adds: open(source), close(), setInvite({code, inviter} | null), sendBySms(), track(name, data), api (the backend's base URL).
(function(){
  const host = window.cuedSignup = window.cuedSignup || {};
  const API = 'https://web-production-90171c.up.railway.app';
  const WAITLIST_ENDPOINT = API + '/waitlist';
  const CHANNEL_ENDPOINT  = API + '/signup/channel';

  const overlay   = document.getElementById('waitlistOverlay');
  const closeBtn  = document.getElementById('waitlistClose');
  const body      = document.getElementById('coMsgs');
  const form      = document.getElementById('coForm');
  const footer    = document.getElementById('coInputArea');
  const progress  = document.getElementById('coProgress');
  const submitBtn = document.getElementById('coSubmit');
  const errLine   = document.getElementById('coErr');
  if (!overlay || !body || !form || !submitBtn) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  // ── analytics (Umami, head tag) ──
  // Funnel events so the dashboard shows where readers stop, split by which CTA
  // opened the card (`source`). Page views are automatic; these are the only
  // custom events on the site. Every call is a no-op when the tracker hasn't
  // loaded (blocked, offline, jsdom) — the form must never depend on it.
  // Names: signup-open {source} · signup-step {step, name, source} · signup-submit
  // {result, source} · signup-imessage {source} · signup-sms {source}.
  // A step fires the first time its field is answered (in the form's own order,
  // top to bottom); the one optional step, restrictions, is counted as passed
  // when a later field is answered, so a top-to-bottom fill reads 1…15 like
  // the chat did. Printed QR codes / shared links carry `?src=<label>` (or
  // utm_source). That label is `ref` on every event above, so a flyer's scans
  // can be followed into sign-ups, and it fires one `qr-scan {src}` per landing.
  // The label is kept in a variable only (nothing stored in the browser) and
  // never leaves this load. Never put a typed answer in an event.
  const STEP_NAMES = ['', 'name', 'phone', 'occupation', 'age', 'gender', 'stats', 'activity', 'obstacle', 'goals', 'experience', 'routine', 'equipment', 'injuries', 'days', 'time', 'sleep', 'apps', 'cooking', 'diet', 'restrictions', 'consent'];
  const OPTIONAL = new Set(['restrictions']);   // allergies may be blank
  const REQUIRED = STEP_NAMES.slice(1).filter(n => !OPTIONAL.has(n));
  const ref = (() => {
    try {
      const q = new URLSearchParams(location.search);
      const v = (q.get('src') || q.get('utm_source') || '').trim().toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '');
      return v ? v.slice(0, 50) : null;
    } catch (e) { return null; }
  })();
  function track(name, data){
    try {
      if (!(window.umami && typeof window.umami.track === 'function')) return false;
      window.umami.track(name, ref ? Object.assign({}, data, { ref }) : data);
      return true;
    } catch (e) { return false; }
  }
  if (ref){
    // The tracker is a deferred head script; it may land after this runs. Retry
    // briefly, then give up quietly (blocked / offline / jsdom).
    let tries = 0;
    (function scan(){ if (!track('qr-scan', { src: ref }) && tries++ < 20) setTimeout(scan, 250); })();
  }
  const ctaSource = () => overlay.dataset.source || 'unknown';

  const fired = new Set();
  let submitted = {};   // what went up — the SMS fallback needs the phone
  let busy = false;     // declared up here: setLabel() reads it during init
  function markStep(name){
    const n = STEP_NAMES.indexOf(name);
    if (n < 1 || fired.has(n)) return;
    for (let i = 1; i < n; i++) if (!fired.has(i) && OPTIONAL.has(STEP_NAMES[i])) { fired.add(i); track('signup-step', { step: i, name: STEP_NAMES[i], source: ctaSource() }); }
    fired.add(n);
    track('signup-step', { step: n, name, source: ctaSource() });
  }
  function setProgress(pct){
    if (pct == null) pct = STEP_NAMES.slice(1).filter(answered).length / (STEP_NAMES.length - 1) * 100;   // answered rows of all of them — the hairline is "how complete", not "may I submit"
    if (progress) progress.style.setProperty('--p', Math.min(100, Math.round(pct)) + '%');
  }

  // ── reading the form ──
  const fieldOf = name => overlay.querySelector(`[data-f="${name}"]`);   // rows in the form, plus the consent row in the footer
  const ORDER = [...form.querySelectorAll('.fo-field')].map(f => f.dataset.f);   // the questions, DOM order — the screens walk it
  // Every question row is required (founder, 2026-11-20 — reverting the 11-14
  // "only name, number and consent" middle ground: of the first four sign-ups on
  // it, three skipped everything, and the coach then had to collect the whole
  // profile over text at ~25s a turn — "This is so slow" (user 96), a nine-question
  // catch-up bundle, two who never answered the kickoff — the exact slow path
  // the form was built to replace). Only allergies, gmail and a friend's code may
  // stay blank; they post null. occupation (founder, 2026-11-14): profiles by
  // occupation and school are coming; the backend's User.occupation is free text
  // it reads with startswith("student").
  const SKIPPABLE = ['restrictions', 'email', 'referral'];
  const MUST = ORDER.filter(n => !SKIPPABLE.includes(n)).concat('consent');
  const needs = n => MUST.includes(n);   // every question except the three skippable ones (the routine question is asked of everyone — founder, 2026-11-27; it was hidden for "just starting" for an hour)
  const stats = fieldOf('stats');
  const isMetricRow = el => { const row = el.closest('.fo-us, .fo-metric'); return !row || (stats.classList.contains('metric') === row.classList.contains('fo-metric')); };
  const num = el => { const v = parseFloat(String(el.value).replace(',', '.')); return Number.isFinite(v) ? v : NaN; };
  const statIn = k => stats.querySelector(`.fo-in[data-k="${k}"]`);
  // Height + weight resolve to the keys the backend takes for the active unit
  // system (either; nothing is converted here), or null while incomplete.
  function readStats(){
    if (stats.classList.contains('metric')){
      const cm = num(statIn('cm')), kg = num(statIn('kg'));
      if (!(cm >= 120 && cm <= 230 && kg >= 30 && kg <= 270)) return null;
      return { height_cm: Math.round(cm), weight_kg: Math.round(kg * 10) / 10 };
    }
    const ft = num(statIn('ft')), inch = statIn('in').value.trim() === '' ? 0 : num(statIn('in')), lbs = num(statIn('lbs'));
    if (!(ft >= 4 && ft <= 7 && inch >= 0 && inch <= 11 && lbs >= 60 && lbs <= 600)) return null;
    return { height_ft: Math.round(ft), height_in: Math.round(inch), weight_lbs: Math.round(lbs) };
  }
  function read(name){
    const field = fieldOf(name);
    if (!field) return '';
    if (name === 'stats') return readStats();
    if (name === 'consent') return field.querySelector('.fo-consent').classList.contains('sel');
    if (name === 'sleep'){   // two rows of picks: when they're up, when they're asleep
      const g = k => { const c = field.querySelector(`.fo-chips[data-g="${k}"] .fo-chip.sel`); return c ? c.dataset.v : null; };
      return { wake: g('wake'), sleep: g('sleep') };
    }
    const chips = field.querySelector('.fo-chips');
    if (chips) return [...chips.querySelectorAll('.fo-chip.sel')].map(c => c.dataset.v);
    const inp = field.querySelector('.fo-in');
    return inp ? inp.value.trim() : '';
  }
  const validPhone = v => { const d = v.replace(/\D/g, ''); return d.length === 10 || (d.length === 11 && d[0] === '1'); };
  const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
  const one  = v => Array.isArray(v) && v.length === 1;
  const some = v => Array.isArray(v) && v.length > 0;
  const statsTouched = () => [...stats.querySelectorAll('.fo-in')].filter(isMetricRow).some(i => i.value.trim() !== '');
  // VALID = "may be posted as is" (never a wrong fact: a half-typed height &
  // weight, a 4-digit age or a bad email are refused). Whether a blank row may be
  // LEFT blank is MUST's call, checked beside VALID on "next" and on submit.
  const VALID = {
    name: v => v.length > 0,
    phone: validPhone,
    occupation: some,
    consent: v => v === true,
    age: v => v === '' || /^\d{1,3}$/.test(v),
    stats: v => !!v || !statsTouched(),
    gender: () => true, goals: () => true, obstacle: () => true, experience: () => true, equipment: () => true,
    days: () => true, time: () => true, diet: () => true, restrictions: () => true, apps: () => true,
    activity: () => true, routine: () => true, sleep: () => true, cooking: () => true,
    injuries: v => !(v.length === 1 && v[0] === 'other' && !injNote()),   // "something else" alone has to say what
    email: v => !v || validEmail(v),
    referral: () => true,
  };
  // ── answers ──
  const LABELS = {};
  form.querySelectorAll('.fo-chip').forEach(c => { LABELS[c.closest('.fo-field').dataset.f + ':' + c.dataset.v] = c.textContent.trim(); });
  const answered = name => {
    const v = read(name);
    if (name === 'restrictions' || name === 'referral') return v.length > 0;
    if (name === 'email') return v.length > 0 && validEmail(v);
    if (name === 'age') return /^\d{1,3}$/.test(v);
    if (name === 'stats') return !!v;
    if (name === 'consent') return v === true;
    if (name === 'sleep') return !!(v.wake && v.sleep);
    if (name === 'injuries') return v.length > 0 && VALID.injuries(v);
    return Array.isArray(v) ? v.length > 0 : v !== '' && v !== false && v !== null;
  };
  function summary(name){
    const v = read(name);
    if (!answered(name)) return '';
    if (name === 'stats') return v.height_cm != null ? `${v.height_cm} cm, ${v.weight_kg} kg` : `${v.height_ft}'${v.height_in}, ${v.weight_lbs} lbs`;
    if (name === 'occupation'){ const o = occupationOf(); return [o.kind === 'other' ? 'something else' : o.kind === 'working' ? 'i work' : o.kind, o.school, o.job].filter(Boolean).join(' · '); }
    if (name === 'referral') return v.toUpperCase();
    if (Array.isArray(v)) return v.map(x => LABELS[name + ':' + x] || x).join(', ');
    return v;
  }
  // Injuries as the backend takes them: free text, "none" when there are none (signup_stats.py).
  const injNote = () => (form.querySelector('#foInjNote') || { value: '' }).value.trim();
  function injuriesText(){
    const v = read('injuries');
    if (!v.length) return null;
    if (v.includes('none')) return 'none';
    const parts = v.filter(x => x !== 'other').map(x => LABELS['injuries:' + x] || x).join(', ');
    const note = injNote();
    return note ? (parts ? `${parts} — ${note}` : note) : (parts || null);
  }
  // What goes up for occupation: a free-text `occupation` the backend already
  // reads ("student" first when they study, so its startswith("student") checks
  // hold), `school` and `job` on their own keys for the profiles to come, and the
  // picked `occupation_kind`.
  function occupationOf(){
    const kind = read('occupation')[0] || null;
    const field = fieldOf('occupation');
    const school = (kind === 'student' || kind === 'both') ? field.querySelector('#foSchool').value.trim() : '';
    const job = (kind === 'working' || kind === 'both') ? field.querySelector('#foJob').value.trim() : '';
    let occupation = null;
    if (kind === 'student') occupation = school ? `student at ${school}` : 'student';
    else if (kind === 'working') occupation = job || 'working';
    else if (kind === 'both') occupation = `student${school ? ' at ' + school : ''}${job ? ', works as ' + job : ''}`;
    else if (kind === 'other') occupation = job || 'other';
    return { kind, school: school || null, job: job || null, occupation };
  }
  // ── the screens ──
  // Five short screens (.fo-page), one shown at a time; every question on the current one is open
  // (.open — which is also what "is this question on screen" means to the tests). "next" checks only
  // the current screen: the first question that is blank-but-required or half-typed is flagged and the
  // reader stays; otherwise the next screen slides in. "back" never checks anything. Enter in a typed
  // field walks to the screen's next typed field, and from the last one acts as "next". A step dot
  // jumps back to any screen already seen. Submit checks everything and goes to the first gap's screen.
  const PAGES = [...form.querySelectorAll('.fo-page')], LAST = PAGES.length - 1;
  const nextBtn = document.getElementById('coNext'), backBtn = document.getElementById('coBack'), stepsEl = document.getElementById('coSteps');
  const namesOn = i => [...PAGES[i].querySelectorAll('.fo-field')].map(f => f.dataset.f);
  const pageOf = name => name === 'consent' ? LAST : PAGES.findIndex(pg => pg.contains(fieldOf(name)));
  const gap = names => names.find(n => !VALID[n](read(n)) || (needs(n) && !answered(n)));
  let page = 0, seen = 0;
  const dots = PAGES.map((pg, i) => {
    const b = document.createElement('button'); b.type = 'button';
    b.setAttribute('aria-label', `step ${i + 1} of ${PAGES.length}: ${pg.querySelector('.fo-sec-h').firstChild.textContent.trim()}`);
    b.addEventListener('click', () => { if (i <= seen && i !== page) showPage(i, true); });
    if (stepsEl) stepsEl.appendChild(b);
    return b;
  });
  // typed fields a reader can actually reach on a screen (the active unit row; the occupation detail for the picked kind)
  const reachable = inp => {
    const f = inp.closest('.fo-field'), sub = inp.closest('.fo-sub');
    if (f.hidden) return false;   // the referral row on a friend's invite: the code is already in
    if (sub) return f.classList.contains(sub.classList.contains('school') ? 'student' : sub.classList.contains('note') ? 'noted' : 'working');
    return isMetricRow(inp);
  };
  function focusFirst(){
    if (!window.matchMedia('(min-width: 768px)').matches) return;   // phones: focusing opens the keyboard over the sheet
    const ins = [...PAGES[page].querySelectorAll('.fo-in')].filter(reachable);
    const el = ins.find(x => !x.value.trim()) || null;
    if (el) el.focus({ preventScroll: true });
  }
  function showPage(i, focus){
    const from = page;
    page = Math.max(0, Math.min(LAST, i)); seen = Math.max(seen, page);
    PAGES.forEach((pg, k) => {
      const on = k === page;
      pg.hidden = !on; pg.classList.toggle('cur', on); pg.classList.toggle('rev', on && page < from);
      pg.querySelectorAll('.fo-field').forEach(f => f.classList.toggle('open', on));
    });
    overlay.classList.toggle('first', page === 0);
    overlay.classList.toggle('last', page === LAST);
    dots.forEach((b, k) => { b.classList.toggle('cur', k === page); b.classList.toggle('seen', k <= seen && k !== page); if (k === page) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    // the mascot's pose and the preview's status line follow the screen
    const pose = PAGES[page].dataset.pose;
    overlay.querySelectorAll('.pose img').forEach(im => im.classList.toggle('on', im.dataset.pose === pose));
    const st = document.getElementById('pvStatus'); if (st) st.textContent = PAGES[page].dataset.status || '';
    body.scrollTop = 0;
    hideErr();
    preview();
    if (focus) focusFirst();
  }
  function next(){
    const bad = gap(namesOn(page));
    if (bad){ flag(bad); return; }
    if (page < LAST) showPage(page + 1, true); else submitProfile();
  }
  function refresh(name){
    fieldOf(name).classList.toggle('done', answered(name));
    setLabel();
  }
  // The button reads "sign up" throughout. (2026-11-14 → 11-20 it switched to
  // "sign up now, i'll ask the rest over text" once the three required rows were
  // in — the rows are all required again, so there is no "rest".)
  function setLabel(){
    if (busy) return;
    submitBtn.textContent = 'sign up';
  }
  // The first time a field has a valid answer its step fires (optional
  // restrictions: when something is typed). Any flag on it clears as they fix it.
  function changed(name){
    const field = fieldOf(name);
    field.classList.remove('bad');
    hideErr();
    if (name === 'injuries'){ const v = read('injuries'), was = field.classList.contains('noted'); field.classList.toggle('noted', v.length > 0 && !v.includes('none')); if (!was && field.classList.contains('noted')) showRow('injuries'); }   // the note box (scrolled into view when it appears)
    if (answered(name) && STEP_NAMES.includes(name)) markStep(name);
    refresh(name);
    setProgress();
    preview();
  }

  // ── the live preview ──
  // What cued would text back, assembled from the answers so far: a hello by first name, a line about
  // classes or work, the stats line, the goal, their routine, injuries, a week card with the days they picked lit,
  // wake and sleep, the tracker, food,
  // and a last line on the final screen. Desktop shows it as a phone beside the form; under 1024px its
  // latest line shows as one bubble under the header. Typed text only ever goes in through textContent,
  // and none of it leaves the page or enters an analytics event.
  const pv = document.getElementById('pvThread'), peek = overlay.querySelector('#coPeek span');
  const lbl = (n, v) => LABELS[n + ':' + v] || v;
  const EQUIP = { full_gym: 'at a full gym', limited_gym: 'at a limited gym', home_gym: 'with a home gym', bodyweight: 'bodyweight only' };
  const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const ACTIVITY = { sitting: 'sedentary — mostly sitting', walking: 'lightly active — some walking', feet: 'active — on my feet most of the day', physical: 'very active — physical job or sport' };   // phrases, as the backend's activity_level column holds them
  const COOK = { cook_myself: 'you cook', dining_hall: 'dining hall', mostly_eat_out: 'mostly eating out', mix: 'a mix of cooking and eating out' };
  const UP = { '06:00': 'before 7', '08:00': 'around 8', '10:00': 'around 10', '12:00': 'around noon' };
  const DOWN = { '21:30': 'before 10', '23:00': 'around 11', '01:00': 'around 1', '03:00': 'after 2' };
  function previewItems(){
    const out = [];
    const first = read('name').split(/\s+/)[0].toLowerCase();
    out.push(['hi', first ? `hey ${first}.` : null]);                      // null = three dots, waiting for a name
    const o = occupationOf();
    if (o.kind === 'student') out.push(['who', `a student${o.school ? ' at ' + o.school.toLowerCase() : ''}. i'll work around your classes.`]);
    else if (o.kind === 'working') out.push(['who', `${o.job ? o.job.toLowerCase() + '. ' : ''}i'll work around your job.`]);
    else if (o.kind === 'both') out.push(['who', "classes and a job. i'll fit training around both."]);
    if (read('stats')) out.push(['stats', `${summary('stats')}. i'll set your calories and protein from that.`]);
    const goals = read('goals');
    if (goals.length){ const eq = read('equipment')[0]; out.push(['goal', `${goals.map(g => lbl('goals', g)).join(' + ')}${eq ? ', ' + EQUIP[eq] : ''}. i'll build your first workout around that.`]); }
    const split = read('routine')[0];
    if (split) out.push(['split', split === 'none' ? "no routine yet. i'll build you one." : `${lbl('routine', split)}. i'll build on that.`]);
    const inj = read('injuries');
    if (inj.length && !inj.includes('none') && VALID.injuries(inj)){
      const parts = inj.filter(x => x !== 'other').map(x => lbl('injuries', x));
      out.push(['inj', parts.length ? `i'll work around your ${parts.join(' and ')}.` : "noted. i'll work around that."]);
    }
    const days = read('days');
    if (days.length) out.push(['week', { days, times: read('time').map(t => lbl('time', t)) }]);
    const sl = read('sleep');
    if (sl.wake && sl.sleep) out.push(['sleep', `up ${UP[sl.wake]}, asleep ${DOWN[sl.sleep]}. i'll keep my texts inside that.`]);
    const tools = read('apps');
    if (tools.length) out.push(['apps', tools.includes('none') ? 'no tracker? just text me how it went.' : `i'll read your ${tools.map(a => lbl('apps', a)).join(' + ')}.`]);
    const cook = read('cooking')[0], diet = read('diet')[0];
    if (cook || diet){
      const r = read('restrictions').toLowerCase();
      const bits = [cook ? COOK[cook] : null, diet ? (diet === 'omnivore' ? 'no restrictions' : lbl('diet', diet)) : null, r ? 'minus ' + r : null].filter(Boolean);
      out.push(['food', `${bits.join(', ')}. i'll plan meals around that.`]);
    }
    if (page === LAST) out.push(['go', "that's everything. sign up and i'll text you."]);
    return out;
  }
  function weekCard(el, v){
    if (!el.firstChild){
      el.innerHTML = '<div class="pv-wk-h"><span>your week</span><span class="pv-wk-c"></span></div><div class="pv-wk">' + ['m', 't', 'w', 't', 'f', 's', 's'].map(d => `<div><i></i>${d}</div>`).join('') + '</div>';
    }
    el.querySelector('.pv-wk-c').textContent = `${v.days.length} day${v.days.length === 1 ? '' : 's'}${v.times.length ? ' · ' + v.times.join(' + ') : ''}`;
    el.querySelectorAll('.pv-wk i').forEach((c, k) => c.classList.toggle('on', v.days.includes(DAY_KEYS[k])));   // the days they actually picked
  }
  function preview(){
    const items = previewItems();
    if (pv){
      const keep = new Set(items.map(it => it[0]));
      [...pv.children].forEach(el => { if (!keep.has(el.dataset.k)) el.remove(); });
      items.forEach(([key, val]) => {
        let el = pv.querySelector(`[data-k="${key}"]`);
        if (!el){
          el = document.createElement('div'); el.dataset.k = key; el.className = 'pv-msg' + (key === 'week' ? ' pv-card' : '');
          requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('in')));
        }
        pv.appendChild(el);   // (re)appending keeps the thread in the items' order
        if (key === 'week') weekCard(el, val);
        else if (val === null){ if (!el.classList.contains('pv-dots')){ el.classList.add('pv-dots'); el.innerHTML = '<i></i><i></i><i></i>'; } }
        else { el.classList.remove('pv-dots'); if (el.textContent !== val) el.textContent = val; }
      });
    }
    if (peek){
      const last = items.filter(it => it[1] !== null).pop();
      peek.textContent = !last ? '' : last[0] === 'week' ? `${last[1].days.join(', ')}${last[1].times.length ? ' · ' + last[1].times.join(' + ') : ''}. got it.` : last[1];
    }
  }

  // ── wiring ──
  form.querySelectorAll('.fo-field').forEach(f => { const q = f.querySelector('.fo-q'); f.querySelectorAll('.fo-in:not([aria-label]):not([id="foSchool"]):not([id="foJob"])').forEach(inp => q && inp.setAttribute('aria-labelledby', q.id)); });
  // …and every answer group is named by its question too ("gender, radio group", not "radio group")
  form.querySelectorAll('.fo-field').forEach(f => { const q = f.querySelector('.fo-q'); f.querySelectorAll('[role="radiogroup"]:not([aria-label]):not([aria-labelledby]), [role="group"]:not([aria-label]):not([aria-labelledby])').forEach(g => q && g.setAttribute('aria-labelledby', q.id)); });
  form.querySelectorAll('.fo-chips').forEach(group => {
    const multi = group.dataset.multi === '1';
    const name = group.closest('.fo-field').dataset.f;
    group.querySelectorAll('.fo-chip').forEach(chip => chip.addEventListener('click', () => {
      if (multi){
        const on = chip.classList.toggle('sel');
        chip.setAttribute('aria-checked', String(on));
        // "nothing yet" / "none" is exclusive: picking it clears the rest, picking anything else clears it.
        if ((name === 'apps' || name === 'injuries') && on){
          const none = chip.dataset.v === 'none';
          group.querySelectorAll('.fo-chip.sel').forEach(c => { if (c !== chip && (none || c.dataset.v === 'none')) { c.classList.remove('sel'); c.setAttribute('aria-checked', 'false'); } });
        }
        changed(name);
      } else {
        group.querySelectorAll('.fo-chip').forEach(c => { c.classList.remove('sel'); c.setAttribute('aria-checked', 'false'); });
        chip.classList.add('sel'); chip.setAttribute('aria-checked', 'true');
        if (group.dataset.stay === '1'){
          // occupation: the pick reveals its detail box (school / work)
          const f = group.closest('.fo-field'), k = chip.dataset.v;
          f.classList.toggle('student', k === 'student' || k === 'both');
          f.classList.toggle('working', k === 'working' || k === 'both');
          changed(name);
          const sub = f.querySelector(k === 'working' ? '#foJob' : (k === 'other' ? null : '#foSchool'));
          if (sub && f.classList.contains('open')) sub.focus({ preventScroll: true });
        } else changed(name);
      }
    }));
  });
  const consentBtn = overlay.querySelector('.fo-consent');
  consentBtn.addEventListener('click', e => {
    if (e.target.closest('a')) return;   // the terms / privacy links open, nothing toggles
    const on = consentBtn.classList.toggle('sel');
    consentBtn.setAttribute('aria-checked', String(on));
    changed('consent');
  });
  // Units: default by locale (en-US → ft/lb, everyone else → cm/kg); the toggle
  // swaps the row of number fields.
  if (!/^en-US$/i.test(navigator.language || 'en-US')) stats.classList.add('metric');
  stats.querySelectorAll('.co-unit').forEach(u => {
    const sync = () => { const on = (u.dataset.metric === '1') === stats.classList.contains('metric'); u.classList.toggle('sel', on); u.setAttribute('aria-checked', String(on)); };
    sync();
    u.addEventListener('click', () => { stats.classList.toggle('metric', u.dataset.metric === '1'); stats.querySelectorAll('.co-unit').forEach(x => x.dispatchEvent(new Event('sync'))); changed('stats'); const el = [...stats.querySelectorAll('.fo-in')].find(isMetricRow); if (el) el.focus({ preventScroll: true }); });
    u.addEventListener('sync', sync);
  });
  // the gliding pill behind the picked unit (css: .co-unit-pill): placed from the picked option's box; a switch
  // squashes it for a beat, then it springs to the new place
  const units = stats.querySelector('.co-units');
  if (units){
    const pill = document.createElement('i'); pill.className = 'co-unit-pill'; pill.setAttribute('aria-hidden', 'true'); units.prepend(pill);
    const place = () => { const u = units.querySelector('.co-unit.sel'); if (!u || !u.offsetWidth) return; pill.style.width = u.offsetWidth + 'px'; pill.style.setProperty('--x', u.offsetLeft + 'px'); units.classList.add('glide'); };
    units.querySelectorAll('.co-unit').forEach(u => u.addEventListener('click', () => {
      pill.classList.add('sq'); setTimeout(() => { pill.classList.remove('sq'); place(); }, 110);
    }));
    document.addEventListener('cued:signup', e => { if (e.detail && e.detail.open) requestAnimationFrame(place); });
    if ('ResizeObserver' in window) new ResizeObserver(place).observe(units);
  }
  const phoneIn = form.querySelector('#foPhone');
  phoneIn.addEventListener('input', () => {
    // Formats as they type — (510) 555-1234 — so the number reads back like a contact card.
    let d = phoneIn.value.replace(/\D/g, '');
    if (d.length === 11 && d[0] === '1') d = d.slice(1);
    d = d.slice(0, 10);
    phoneIn.value = d.length > 6 ? `(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6)}`
                  : d.length > 3 ? `(${d.slice(0,3)}) ${d.slice(3)}`
                  : d;
  });
  overlay.querySelectorAll('.fo-in').forEach(inp => {
    const name = inp.closest('.fo-field').dataset.f;
    inp.addEventListener('input', () => changed(name));
    // Enter walks the screen's typed fields (what enterkeyhint="next" promises): in height & weight the
    // row's empty boxes first, then the next reachable field on this screen; from the last one it is "next".
    inp.addEventListener('keydown', e => {
      if (e.key !== 'Enter') return;
      e.preventDefault();
      if (name === 'stats'){
        const boxes = [...stats.querySelectorAll('.fo-in')].filter(isMetricRow);
        const after = boxes.slice(boxes.indexOf(inp) + 1).find(x => !x.value.trim());
        if (after){ after.focus(); return; }
      }
      const ins = [...PAGES[page].querySelectorAll('.fo-in')].filter(reachable);
      const after = ins[ins.indexOf(inp) + 1];
      if (after) after.focus(); else next();
    });
  });
  form.addEventListener('submit', e => { e.preventDefault(); submitProfile(); });
  submitBtn.addEventListener('click', submitProfile);
  if (nextBtn) nextBtn.addEventListener('click', next);
  if (backBtn) backBtn.addEventListener('click', () => { if (page > 0) showPage(page - 1, true); });
  ORDER.forEach(refresh);
  refresh('consent');
  showPage(0);

  function showErr(text){ if (errLine){ errLine.textContent = text; errLine.classList.add('show'); } }
  function hideErr(){ if (errLine){ errLine.textContent = ''; errLine.classList.remove('show'); } }
  function flag(name){
    const field = fieldOf(name);
    if (pageOf(name) !== page) showPage(pageOf(name));
    field.classList.add('bad');
    field.classList.remove('co-shake');
    requestAnimationFrame(() => field.classList.add('co-shake'));
    showRow(name);
    const inp = [...field.querySelectorAll('.fo-in')].find(x => !x.value.trim() && reachable(x));
    if (inp) inp.focus({ preventScroll: true });
  }
  // Scroll the screen only as far as it takes to show a question (a flagged one, or the field the phone
  // keyboard just covered).
  function showRow(name){
    const field = fieldOf(name);
    if (!body.contains(field)) return;   // the consent line lives in the footer, always on screen
    const top = field.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop, h = field.offsetHeight, PAD = 16;
    let to = body.scrollTop;
    if (top - PAD < to) to = top - PAD; else if (top + h + PAD > to + body.clientHeight) to = Math.min(top - PAD, top + h + PAD - body.clientHeight); else return;
    to = Math.max(0, Math.round(to));
    if (body.scrollTo) body.scrollTo({ top: to, behavior: reduced.matches ? 'auto' : 'smooth' }); else body.scrollTop = to;
  }

  // ── submit ──
  function collect(){
    const full = read('name');
    const times = read('time');
    let tools = read('apps'); if (tools.includes('none')) tools = ['none'];
    const email = read('email');
    return {
      name: full.split(/\s+/)[0],   // what the coach says — first name only, never the full name
      full_name: full,              // for us (admin, email later); the backend keeps it aside
      phone: read('phone'),
      email: email ? email.toLowerCase() : null,
      source: ctaSource(),
      ts: new Date().toISOString(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      active: false,
      status: 'waitlist',
      ...(() => { const o = occupationOf(); return { occupation: o.occupation, occupation_kind: o.kind, school: o.school, job: o.job }; })(),
      // Every question row is required, so these all arrive; only allergies, gmail
      // and the referral code may be blank, and post null.
      age: read('age') ? Number(read('age')) : null,
      gender: read('gender')[0] || null,
      goal: read('goals').length ? read('goals') : null,
      biggest_obstacle: read('obstacle')[0] || null,
      experience: read('experience')[0] || null,
      equipment: read('equipment')[0] || null,
      // the objective stats (backend #155) — either unit system, backend converts
      ...(read('stats') || {}),
      workout_days: read('days').length ? read('days') : null,   // WHICH days since 2026-11-27 (["mon","wed","fri"], week order) — the backend took a count or day names all along
      // new on the form 2026-11-27 so the coach stops asking them over text:
      injuries: injuriesText(),                                           // "none" | "shoulder, knee — left knee, no deep squats"
      current_split: read('routine')[0] || null,                          // ppl | upper_lower | full_body | bro_split | custom | none — asked of everyone, beginners included
      activity_level: ACTIVITY[read('activity')[0]] || null,
      cooking_situation: read('cooking')[0] || null,                      // cook_myself | dining_hall | mostly_eat_out | mix
      wake_time: read('sleep').wake, sleep_time: read('sleep').sleep,     // HH:MM, the middle of the range they picked
      workout_time: times[0] || null,
      workout_times: times.length > 1 ? times : null,
      diet: read('diet')[0] || null,
      restrictions: read('restrictions') || null,
      existing_tools: tools.length ? tools : null,
      referral_code: read('referral').toUpperCase() || null,   // a friend's code (backend referrals.py credits them)
      sms_consent: true,
    };
  }
  async function submitProfile(){
    if (busy) return;
    const bad = gap(ORDER.concat('consent'));
    if (bad){ flag(bad); return; }
    hideErr();
    busy = true;
    submitBtn.disabled = true;
    const label = submitBtn.textContent;
    submitBtn.textContent = 'setting you up…';
    submitBtn.classList.add('sending');   // the button folds into a progress track while the sign-up posts (css/signup.css)
    const payload = collect();
    submitted = payload;
    try {
      const res = await fetch(WAITLIST_ENDPOINT, { method: 'POST', headers: {'Content-Type': 'application/json'},
                                                 body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && (data.status === 'ok' || data.status === 'exists')){
        const link = data.imessage_link;
        const linkOk = typeof link === 'string' && /^https:\/\//.test(link);
        const already = data.status === 'exists';
        const live = data.live === true;   // absent → an older backend: still the waitlist
        setProgress(100);
        track('signup-submit', { result: (live ? 'live' : 'waitlist') + (already ? '-exists' : ''), source: ctaSource() });
        const first = payload.name;
        let title, text;
        if (live && !already){
          // Signed up for real. With a link, their tap IS what brings the first
          // text (backend: hook deferred until their first blue text, or until
          // "i don't have an iPhone"); without one it's already on its way.
          title = `you're in, ${first}.`;
          text = linkOk ? "one more thing — text me once from the number you just gave me so i can reach you on iMessage. i'll text you right back and we'll get going."
                        : "just texted you. keep an eye on your messages — that's where everything happens.";
          // The friend's code matched (backend `referral`): say who got the credit.
          const r = data.referral;
          if (r && r.credited && r.referrer) text += ` ${String(r.referrer).toLowerCase()} gets the referral credit.`;
          else if (payload.referral_code && r && r.credited === false) text += " that referral code didn't match anyone, but you're in all the same.";
        } else if (live && already){
          title = "you're already signed up.";
          text = linkOk ? "i'm right here — text me whenever." : "nothing else to do here — text me whenever.";
        } else {
          title = already ? (data.message || "you're already on the list.").toLowerCase() : `you're on the list, ${first}.`;
          text = linkOk ? "one more thing — text me once so i can reach you on iMessage the second your spot opens. from the number you just gave me."
                        : (already ? 'nothing else to do here.' : "i'll text you the second your spot opens. keep an eye on your messages.");
        }
        const result = { state: (live ? (already ? 'exists' : 'live') : (already ? 'waitlist-exists' : 'waitlist')), first,
                         link: linkOk ? link : null, title, text, referral: data.referral || null };
        let taken = false;
        try { taken = typeof host.onSuccess === 'function' && host.onSuccess(result) === true; } catch (e) { taken = false; }
        if (!taken) successScreen(title, text, linkOk ? link : null);
      } else {
        track('signup-submit', { result: 'rejected', source: ctaSource() });
        showErr((data && data.message) || 'something went wrong — try again?');
      }
    } catch (err) {
      track('signup-submit', { result: 'error', source: ctaSource() });
      showErr('connection error — check your internet and try again.');
    }
    busy = false;
    submitBtn.classList.remove('sending');
    submitBtn.disabled = false;
    submitBtn.textContent = label;
    setLabel();
  }

  // "i don't have an iPhone": the coach's first text goes by SMS now. {ok, hook_sent}; never throws.
  async function sendBySms(){
    track('signup-sms', { source: ctaSource() });
    try {
      const r = await fetch(CHANNEL_ENDPOINT, { method: 'POST', headers: {'Content-Type': 'application/json'},
                                              body: JSON.stringify({ phone: submitted.phone, channel: 'sms' }) });
      const d = await r.json().catch(() => ({}));
      return { ok: !!(r.ok && d.status === 'ok'), hook_sent: !!d.hook_sent };
    } catch (e) { return { ok: false, hook_sent: false }; }
  }

  function successScreen(title, text, link){
    body.innerHTML = '';
    footer.style.display = 'none';
    overlay.classList.add('sent');   // desktop: the wide card shrinks back around the success screen
    const s = document.createElement('div');
    s.className = 'co-success';
    s.innerHTML = '<div class="co-success-icon">🎉</div><h3></h3><p></p>';
    s.querySelector('h3').textContent = title;
    s.querySelector('p').textContent = text;
    // the finish: the PR stars and the dumbbell burst out to either side of the 🎉 (x, y, width, tilt) — nothing above it, the header is right there
    const burst = document.createElement('span'); burst.className = 'co-burst'; burst.setAttribute('aria-hidden', 'true');
    [['star-pr', -116, -30, 46, -14], ['star', -76, 32, 24, 12], ['dumbbell', -178, 26, 62, -10], ['star-pr-2', 112, -36, 42, 14], ['star', 84, 30, 24, -10], ['star-2', 150, 6, 22, 20], ['star-2', 190, 44, 16, -16]]
      .forEach(([n, x, y, w, r], k) => { const im = new Image(); im.alt = ''; im.src = 'assets/props/' + n + '.webp'; im.style.cssText = `--x:${x}px;--y:${y}px;--w:${w}px;--r:${r}deg;--d:${(k * .05).toFixed(2)}s`; burst.appendChild(im); });
    s.querySelector('.co-success-icon').appendChild(burst);
    if (link){
      // iMessage-first (Photon shared pool): Cued can't text a new number in
      // blue until that number texts Cued's line once. The link opens Messages
      // pre-addressed with "hey cued" typed in; their send opens the line and
      // (live) the coach's first text is the reply. Secondary: "i don't have an
      // iPhone" → /signup/channel → the first text by SMS, right away.
      const a = document.createElement('a');
      a.className = 'co-confirm co-imsg';
      a.href = link;
      a.textContent = 'text me on iMessage';
      a.addEventListener('click', () => track('signup-imessage', { source: ctaSource() }));
      const alt = document.createElement('button');
      alt.type = 'button';
      alt.className = 'co-alt';
      alt.textContent = "i don't have an iPhone";
      alt.addEventListener('click', async () => {
        alt.disabled = true;
        alt.textContent = 'one sec…';
        const d = await sendBySms();
        if (d.ok){
          a.remove(); alt.remove();
          const note = document.createElement('p');
          note.className = 'co-imsg-note';
          note.textContent = d.hook_sent ? "got it — just texted you by SMS. check your messages."
                                         : "got it — i'll text you by SMS the second your spot opens.";
          s.appendChild(note);
        } else { alt.disabled = false; alt.textContent = "i don't have an iPhone"; }
      });
      s.appendChild(a);
      s.appendChild(alt);
    }
    body.appendChild(s);
  }

  // ── open / close ──
  // While open, the overlay is sized to the VISUAL viewport (window.visualViewport):
  // on phones an open keyboard shrinks it, so the sheet shrinks with it and the
  // field in focus stays on screen instead of sliding under the keys.
  const vv = window.visualViewport;
  function fitViewport(){
    if (!vv || !overlay.classList.contains('open')) return;
    overlay.style.height = Math.round(vv.height) + 'px';
    overlay.style.top = Math.round(vv.offsetTop) + 'px';
    // width/left too: if the page is zoomed (pinch, or an earlier focus zoom),
    // the layout viewport is wider than what's on screen — fit the sheet to
    // the visible part instead of letting its right side run off the edge.
    overlay.style.width = Math.round(vv.width) + 'px';
    overlay.style.left = Math.round(vv.offsetLeft) + 'px';
    // The keyboard just took half the screen: keep the field they're typing in on it.
    const el = document.activeElement;
    if (el && el.classList && el.classList.contains('fo-in') && form.contains(el)) showRow(el.closest('.fo-field').dataset.f);
  }
  let lastFocus = null;
  let opened = false;
  // A modal card: while it is open everything else on the page is `inert`, so Tab can't walk out onto
  // the dimmed page behind it and a screen reader reads only the card. Only what WE made inert is given
  // back on close (an element the page had already made inert stays that way).
  let inerted = [];
  function setPageInert(on){
    if (!on){ inerted.forEach(el => el.removeAttribute('inert')); inerted = []; return; }
    for (let node = overlay; node && node !== document.body && node.parentElement; node = node.parentElement){
      for (const sib of node.parentElement.children){
        if (sib === node || sib.tagName === 'SCRIPT' || sib.tagName === 'STYLE' || sib.hasAttribute('inert')) continue;
        sib.setAttribute('inert', ''); inerted.push(sib);
      }
    }
  }
  // Origin-aware open: the card grows out of the button that was clicked (desktop/tablet; phones keep the bottom
  // sheet's slide-up). The last click is remembered for a moment; the sheet's transform-origin is set to that point.
  let lastClick = null;
  document.addEventListener('pointerdown', e => { const b = e.target.closest && e.target.closest('button,a'); if (b) lastClick = { r: b.getBoundingClientRect(), t: Date.now() }; }, true);
  function aimSheet(){
    const sheet = overlay.querySelector('.co-sheet');
    overlay.classList.remove('from-origin');
    if (!sheet || !lastClick || Date.now() - lastClick.t > 1500) return;
    if (matchMedia('(max-width: 767.98px)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cx = lastClick.r.left + lastClick.r.width / 2, cy = lastClick.r.top + lastClick.r.height / 2;
    sheet.style.transformOrigin = `${Math.round(cx - sheet.offsetLeft)}px ${Math.round(cy - sheet.offsetTop)}px`;
    sheet.style.transition = 'none';   // jump to the collapsed state (no transition into it)…
    overlay.classList.add('from-origin');
    void sheet.offsetWidth;            // …commit it…
    sheet.style.transition = '';       // …so .open grows it from there
  }
  function open(source){
    lastFocus = document.activeElement;
    aimSheet();
    overlay.dataset.source = source || 'unknown';
    overlay.classList.add('open');
    overlay.setAttribute('aria-hidden', 'false');
    if (!inerted.length) setPageInert(true);
    document.body.style.overflow = 'hidden';
    if (vv){ vv.addEventListener('resize', fitViewport); vv.addEventListener('scroll', fitViewport); fitViewport(); }
    if (!opened){ opened = true; track('signup-open', { source: ctaSource() }); }   // re-opening keeps what they've filled in
    document.dispatchEvent(new CustomEvent('cued:signup', { detail: { open: true } }));   // index.html's film pauses under the card
    // the later poses are fetched the first time the card opens, not with the page
    overlay.querySelectorAll('.pose img[data-src]').forEach(im => { im.src = im.dataset.src; im.removeAttribute('data-src'); });
    focusFirst();   // desktop: the cursor lands in the screen's first empty field. Phones: no — focusing opens the keyboard over the sheet.
  }
  window.openWaitlist = open;

  function close(){
    overlay.classList.remove('open');
    overlay.setAttribute('aria-hidden', 'true');
    setPageInert(false);   // before focus goes back to the button that opened the card
    document.body.style.overflow = '';
    if (vv){ vv.removeEventListener('resize', fitViewport); vv.removeEventListener('scroll', fitViewport); }
    overlay.style.height = ''; overlay.style.top = ''; overlay.style.width = ''; overlay.style.left = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    document.dispatchEvent(new CustomEvent('cued:signup', { detail: { open: false } }));
    try { if (typeof host.onClose === 'function') host.onClose(); } catch (e) {}
  }

  // ── a friend's invite (invite.html) ──
  // The invite link carries the friend's code, so the form never asks for it: the referral row is hidden
  // and the code goes up as `referral_code` like a typed one. `inviter` is their first name, shown once in
  // the header ("kate's invite"). null puts the row back (an invite that turned out not to be active).
  function setInvite(v){
    const code = v && v.code ? String(v.code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 16) : '';
    const row = fieldOf('referral'), inp = form.querySelector('#foRef'), tag = overlay.querySelector('.co-head-inv');
    row.hidden = !!code;
    if (code) inp.value = code; else if (inp.dataset.invite) inp.value = '';
    inp.dataset.invite = code ? '1' : '';
    const name = code && v.inviter ? String(v.inviter).trim().split(/\s+/)[0].toLowerCase().slice(0, 20) : '';
    if (tag) tag.textContent = name ? `${name}'s invite. ` : '';
    refresh('referral');
  }
  host.open = open; host.close = close; host.setInvite = setInvite; host.sendBySms = sendBySms; host.track = track; host.api = API;
  if (host.invite) setInvite(host.invite);

  const navCta = document.getElementById('navCta');
  const closeCta = document.getElementById('closeCta');
  const floatCta = document.getElementById('floatCta');
  const heroCta = document.getElementById('heroCta');
  const heroCtaTop = document.getElementById('heroCtaTop');
  navCta && navCta.addEventListener('click', () => open('nav'));
  heroCta && heroCta.addEventListener('click', () => open('hero'));
  heroCtaTop && heroCtaTop.addEventListener('click', () => open('hero'));
  closeCta && closeCta.addEventListener('click', () => open('close'));
  floatCta && floatCta.addEventListener('click', () => open('floating'));

  closeBtn && closeBtn.addEventListener('click', close);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && overlay.classList.contains('open')) close();
  });
})();
