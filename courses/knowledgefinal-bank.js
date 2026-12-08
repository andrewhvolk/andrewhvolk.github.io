/* Original practice problems for the MATH 114 final review companion. */
window.math114FinalPractice = (() => {
  const topics = [
    ['units', 'Units, rates, and scientific notation'],
    ['percent', 'Percentages, budgeting, and returns'],
    ['finance', 'Savings plans and loans'],
    ['data', 'Studies, data types, and graphs'],
    ['stats', 'Descriptive statistics and the normal distribution'],
    ['functions', 'Functions and linear models']
  ];

  const number = (label, answer, dp = 0, unit = '', alternate) => ({ type: 'n', label, answer, dp, unit, alternate });
  const choice = (label, answer, ...choices) => ({ type: 'c', label, answer, choices });
  const fmt = (value, dp = 0) => value.toLocaleString('en-US', {
    minimumFractionDigits: dp, maximumFractionDigits: dp
  });
  const money = value => '$' + fmt(value, 2);
  const pct = (value, dp = 1) => fmt(value, dp) + '%';
  const result = value => '<p class="gr-final">' + value + '</p>';
  const question = (id, topic, title, make) => ({ id, topic, title, kind: 'check', make });
  const model = (id, topic, title, make) => ({ id, topic, title, kind: 'self', make });
  const sum = values => values.reduce((total, x) => total + x, 0);
  const loanPayment = (principal, rate, payments) => principal * rate / (1 - (1 + rate) ** -payments);

  function table(headers, rows) {
    return '<table class="fr-table"><thead><tr>' +
      headers.map(label => '<th scope="col">' + label + '</th>').join('') + '</tr></thead><tbody>' +
      rows.map(([label, ...values]) => '<tr><th scope="row">' + label + '</th>' +
        values.map(value => '<td>' + value + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
  }

  function chart({ xLabel, yLabel, xs, ys, points, line = false, bars = null }) {
    const left = 58, right = 404, top = 16, bottom = 158;
    const x = value => left + (right - left) * (value - xs[0]) / (xs.at(-1) - xs[0]);
    const y = value => bottom - (bottom - top) * (value - ys[0]) / (ys.at(-1) - ys[0]);
    const grid = ys.map(value =>
      '<line x1="' + left + '" x2="' + right + '" y1="' + y(value) + '" y2="' + y(value) + '" class="fr-grid"/>' +
      '<text x="50" y="' + (y(value) + 4) + '" text-anchor="end">' + value + '</text>'
    ).join('');
    const ticks = xs.map(value => '<text x="' + x(value) + '" y="176" text-anchor="middle">' + value + '</text>').join('');
    const dots = points.map(([a, b]) => '<circle cx="' + x(a) + '" cy="' + y(b) + '" r="3.7" class="fr-series-0"/>').join('');
    const trace = line ? '<polyline points="' + points.map(([a, b]) => x(a) + ',' + y(b)).join(' ') +
      '" class="fr-line"/>' : '';
    const rectangles = bars ? bars.map(([a, b, c]) => [b, c].map((value, i) =>
      '<rect x="' + (x(a) - 20 + 21 * i) + '" y="' + y(value) + '" width="19" height="' +
      (bottom - y(value)) + '" class="fr-series-' + i + '"/>').join('')).join('') : '';
    const data = bars ? table([xLabel, 'Morning', 'Afternoon'], bars) : table([xLabel, yLabel], points);
    return '<figure class="fr-figure"><svg viewBox="0 0 428 210" role="img" aria-label="' +
      yLabel + ' by ' + xLabel + '. A data table follows the chart.">' + grid + ticks +
      '<path d="M58 16V158H404" class="fr-axis"/>' + trace + rectangles + dots +
      '<text x="231" y="200" text-anchor="middle">' + xLabel + '</text>' +
      '<text transform="translate(16 87) rotate(-90)" text-anchor="middle">' + yLabel + '</text></svg>' +
      (bars ? '<figcaption><span class="fr-key fr-series-0"></span> Morning <span class="fr-key fr-series-1"></span> Afternoon</figcaption>' : '') +
      '<details><summary>View chart data</summary>' + data + '</details></figure>';
  }

  function utilityChart(rows) {
    const names = ['Water', 'Gas', 'Electric'];
    return '<div class="fr-shares" role="group" aria-label="Utility cost shares by month">' +
      rows.map(([month, ...values]) => '<div><strong>' + month + '</strong><div class="fr-stack">' +
        values.map((value, i) => '<span class="fr-series-' + i + '" style="width:' + value +
          '%" title="' + names[i] + ' ' + value + '%"><span class="fr-sr">' + names[i] + ' </span>' +
          value + '%</span>').join('') + '</div></div>').join('') + '</div>' +
      '<p class="fr-legend">' + names.map((name, i) =>
        '<span><span class="fr-key fr-series-' + i + '"></span> ' + name + '</span>').join('') + '</p>';
  }

  const bank = [
    question('hourly', 'units', 'Hourly pay', pick => {
      const pay = pick([390, 510, 625, 735], 435), hours = pick([17, 21, 24, 28], 19);
      return {
        prompt: 'You earn $' + pay + ' for ' + hours + ' hours of work. Find the hourly wage to the nearest cent.',
        parts: [number('Hourly wage', pay / hours, 2, 'dollars per hour')],
        solution: 'Divide total pay by hours worked. ' + result('$' + pay + ' ÷ ' + hours + ' = ' + money(pay / hours) + ' per hour.')
      };
    }),
    question('time-and-mass', 'units', 'Time and metric conversions', pick => {
      const years = pick([2, 3, 6, 8], 5), pounds = pick([8, 13, 19, 24], 16);
      return {
        prompt: 'Convert ' + years + ' years to hours using 365 days per year. Convert ' + pounds +
          ' pounds to kilograms using 1 lb = 0.4536 kg. Round the mass to the nearest tenth.',
        parts: [number('Time', years * 8760, 0, 'hours'), number('Mass', pounds * 0.4536, 1, 'kg')],
        solution: result(years + ' yr × 365 days/yr × 24 hr/day = ' + fmt(years * 8760) + ' hr.') +
          result(pounds + ' lb × 0.4536 kg/lb ≈ ' + fmt(pounds * 0.4536, 1) + ' kg.')
      };
    }),
    question('water', 'units', 'Multistep conversion', pick => {
      const volume = pick([3.8, 5.4, 7.6, 9.2], 4.7), weight = volume * 7.48 * 8.33;
      return {
        prompt: 'A tank holds ' + volume + ' cubic feet of water. Use 7.48 gal/ft³, 8.33 lb/gal, and 2,000 lb per US ton. Find the weight in pounds (nearest tenth) and tons (nearest hundredth).',
        parts: [number('Weight', weight, 1, 'lb'), number('Weight in US tons', weight / 2000, 2, 'tons')],
        solution: 'The cubic feet and gallons cancel in ' + volume + ' × 7.48 × 8.33. Divide that unrounded weight by 2,000 to get tons.' +
          result(fmt(weight, 1) + ' lb and ' + fmt(weight / 2000, 2) + ' US tons.')
      };
    }),
    question('exchange', 'units', 'Currency exchange', pick => {
      const usd = pick([145, 240, 380, 525], 320), rate = pick([16.85, 17.42, 18.17, 19.23], 18.65);
      return {
        prompt: 'At an exchange rate of ' + rate + ' pesos per US dollar, how many pesos would $' + usd + ' buy before fees? Round to the nearest hundredth.',
        parts: [number('Amount received', usd * rate, 2, 'pesos')],
        solution: 'Multiply dollars by pesos per dollar so the dollars cancel.' + result(usd + ' × ' + rate + ' = ' + fmt(usd * rate, 2) + ' pesos.')
      };
    }),
    question('temperature', 'units', 'Fahrenheit and Celsius', pick => {
      const fahrenheit = pick([14, 27, 68, 91], 23), celsius = pick([-15, 7, 19, 34], 28);
      const c = (fahrenheit - 32) / 1.8, f = 1.8 * celsius + 32;
      return {
        prompt: 'Convert ' + fahrenheit + ' °F to Celsius and ' + celsius + ' °C to Fahrenheit. Round each answer to one decimal place.',
        parts: [number('First temperature', c, 1, '°C'), number('Second temperature', f, 1, '°F')],
        solution: result('(' + fahrenheit + ' − 32) ÷ 1.8 ≈ ' + fmt(c, 1) + ' °C.') +
          result('1.8 × (' + celsius + ') + 32 = ' + fmt(f, 1) + ' °F.')
      };
    }),
    question('notation', 'units', 'Scientific and ordinary notation', pick => {
      const coefficient = pick([2.18, 4.26, 5.72, 8.14], 6.42), places = pick([3, 4, 6, 7], 5);
      const large = pick([284000, 6350000, 81200, 47300000], 728000);
      const exponent = Math.floor(Math.log10(large)), mantissa = large / 10 ** exponent;
      const small = (coefficient * 10 ** -places).toFixed(places + 2);
      return {
        prompt: 'Write ' + coefficient + ' × 10<sup>−' + places + '</sup> in ordinary notation. Then express ' +
          fmt(large) + ' as a × 10<sup>n</sup>, with 1 ≤ a &lt; 10.',
        parts: [{ ...number('Ordinary notation', Number(small), places + 2), notation: 'ordinary' }, number('Coefficient a', mantissa, 2),
          number('Exponent n', exponent)],
        solution: 'Move the decimal ' + places + ' places to the left for the negative exponent. For the large number, move it ' +
          exponent + ' places left to get the coefficient.' + result(small + ' and ' + mantissa + ' × 10<sup>' + exponent + '</sup>.')
      };
    }),
    question('relative-change', 'percent', 'Absolute and relative change', pick => {
      const old = pick([420, 540, 680, 750], 640), drop = pick([75, 110, 145, 175], 160);
      return {
        prompt: 'Monthly orders fell from ' + old + ' to ' + (old - drop) + '. Find the signed absolute change and signed relative change. Round the percent to one decimal place.',
        parts: [number('Absolute change', -drop, 0, 'orders'), number('Relative change', -100 * drop / old, 1, '%')],
        solution: 'Subtract the original value from the new value, then divide that change by the original value.' +
          result((old - drop) + ' − ' + old + ' = −' + drop + ' orders. (−' + drop + ' ÷ ' + old + ') × 100% ≈ ' + pct(-100 * drop / old) + '.')
      };
    }),
    question('multiplier', 'percent', 'Percent decrease as a multiplier', pick => {
      const discount = pick([15, 28, 35, 62], 42);
      return {
        prompt: 'A clearance price is ' + discount + '% less than the original price. What decimal multiplier converts the original price to the clearance price?',
        parts: [number('Multiplier', 1 - discount / 100, 2)],
        solution: 'The remaining share is 100% − ' + discount + '%.' + result('Multiply by ' + fmt(1 - discount / 100, 2) + '.')
      };
    }),
    question('weighted-grade', 'percent', 'Weighted percentages', pick => {
      const pre = pick([72, 77, 83, 87], 82), final = pick([86, 91, 94, 98], 94), weight = pick([15, 25, 30, 40], 25);
      const grade = (pre * (100 - weight) + final * weight) / 100;
      return {
        prompt: 'Your average before the final is ' + pre + '% and your final exam grade is ' + final + '%. The final is worth ' +
          weight + '% of the course grade. Find the overall grade to one decimal place.',
        parts: [number('Overall grade', grade, 1, '%'), choice('When would averaging the two percentages directly be valid?', 1,
          'Whenever the final exam score is higher', 'When both components have equal weight', 'Whenever both scores are percentages')],
        solution: 'Weight each percentage by its share of the course grade. Equal weights justify the ordinary mean.' +
          result('(' + (100 - weight) + ' × ' + pre + ' + ' + weight + ' × ' + final + ') ÷ 100 = ' + pct(grade) + '.')
      };
    }),
    question('budget', 'percent', 'Annual and monthly budgets', pick => {
      const monthly = pick([48, 62, 76, 93], 54), semi = pick([180, 245, 315, 410], 285),
        annual = pick([320, 480, 690, 820], 420), total = monthly * 12 + semi * 2 + annual;
      return {
        prompt: 'You pay $' + monthly + ' monthly for internet, $' + semi + ' every six months for auto insurance, and $' +
          annual + ' annually for a membership. Find your annual internet cost, combined annual cost, and average monthly budget (nearest cent).',
        parts: [number('Internet per year', monthly * 12, 0, 'dollars'), number('Combined cost per year', total, 0, 'dollars'),
          number('Monthly budget', total / 12, 2, 'dollars')],
        solution: 'Internet costs ' + money(monthly * 12) + ' per year. Annualize each expense before adding.' +
          result('12 × ' + monthly + ' + 2 × ' + semi + ' + ' + annual + ' = ' + money(total) + ' per year. Divide by 12 to get ' + money(total / 12) + ' per month.')
      };
    }),
    question('return', 'percent', 'Total and annualized investment returns', pick => {
      const shares = pick([80, 120, 150, 240], 150), price = pick([23, 31, 35, 42], 28),
        sale = pick([7200, 8600, 9900, 11400], 5670), years = pick([3, 4, 6, 8], 5);
      const start = shares * price, ratio = sale / start;
      return {
        prompt: 'You buy ' + shares + ' shares at $' + price + ' each and sell them for $' + fmt(sale) + ' after ' + years +
          ' years. Ignore fees and dividends. Find the total and annualized returns to one decimal place.',
        parts: [number('Total return', 100 * (ratio - 1), 1, '%'),
          number('Annualized return', 100 * (ratio ** (1 / years) - 1), 1, '%')],
        solution: 'The initial cost is ' + money(start) + '. Divide the selling price by the initial cost to find the growth factor.' +
          result('Total return = (' + sale + ' ÷ ' + start + ' − 1) × 100% ≈ ' + pct(100 * (ratio - 1)) +
          '. Annualized return = ((' + sale + ' ÷ ' + start + ')<sup>1/' + years + '</sup> − 1) × 100% ≈ ' +
          pct(100 * (ratio ** (1 / years) - 1)) + '.')
      };
    }),
    question('annuity-balance', 'finance', 'Savings balance from regular deposits', pick => {
      const deposit = pick([140, 180, 260, 330], 220), apr = pick([3.6, 4.2, 5.4, 6], 4.8),
        years = pick([2, 4, 6, 8], 5), i = apr / 1200, n = 12 * years, factor = ((1 + i) ** n - 1) / i;
      return {
        prompt: 'Starting at $0, you deposit $' + deposit + ' at the end of each month for ' + years + ' years at ' +
          apr + '% APR compounded monthly. Find the balance and the interest earned. Round to cents.',
        parts: [number('Ending balance', deposit * factor, 2, 'dollars'),
          number('Interest earned', deposit * (factor - n), 2, 'dollars')],
        solution: 'Use the ordinary savings annuity formula with monthly rate ' + fmt(i, 4) + ' and ' + n + ' deposits.' +
          result('$' + deposit + ' × [(1 + ' + i + ')<sup>' + n + '</sup> − 1] ÷ ' + i + ' ≈ ' +
          money(deposit * factor) + '. Subtract ' + money(deposit * n) + ' in deposits to get ' + money(deposit * (factor - n)) + ' in interest.')
      };
    }),
    question('annuity-goal', 'finance', 'Monthly deposit for a savings goal', pick => {
      const goal = pick([18000, 28000, 42000, 60000], 36000), apr = pick([3.6, 4.8, 5.4, 6], 4.2),
        years = pick([4, 6, 9, 12], 8), i = apr / 1200, n = 12 * years;
      const deposit = goal * i / ((1 + i) ** n - 1);
      return {
        prompt: 'You want ' + money(goal) + ' in ' + years + ' years, starting at $0. The account earns ' +
          apr + '% APR compounded monthly. Find the required end-of-month deposit to the nearest cent.',
        parts: [number('Monthly deposit', deposit, 2, 'dollars')],
        solution: 'Divide the goal by the savings annuity factor for ' + n + ' months.' +
          result(money(goal) + ' × ' + i + ' ÷ [(1 + ' + i + ')<sup>' + n + '</sup> − 1] ≈ ' + money(deposit) + '.')
      };
    }),
    question('loan', 'finance', 'Loan payment, total cost, and interest share', pick => {
      const principal = pick([11500, 16800, 23500, 29500], 15600), apr = pick([4.8, 5.4, 6.6, 7.2], 6),
        years = pick([3, 4, 6, 7], 5), i = apr / 1200, n = 12 * years;
      const payment = loanPayment(principal, i, n), total = payment * n, interest = total - principal;
      const roundedPayment = Math.round(payment * 100) / 100;
      const roundedPaymentTotal = Math.round(roundedPayment * n * 100) / 100;
      const roundedPaymentInterest = Math.round((roundedPaymentTotal - principal) * 100) / 100;
      const share = (portion, whole) => 100 * portion / whole;
      return {
        prompt: 'Borrow $' + fmt(principal) + ' at a fixed ' + apr + '% APR for ' + years +
          ' years with monthly payments. Find the monthly payment, total paid, interest paid, and the principal and interest shares of total paid. Round final dollar answers to cents and percent shares to the nearest tenth of a percent. You may multiply the payment before or after rounding it to cents.',
        parts: [number('Monthly payment', payment, 2, 'dollars'),
          number('Total paid', total, 2, 'dollars', roundedPaymentTotal),
          number('Interest paid', interest, 2, 'dollars', roundedPaymentInterest),
          number('Principal share', share(principal, total), 1, '%', share(principal, roundedPaymentTotal)),
          number('Interest share', share(interest, total), 1, '%', share(roundedPaymentInterest, roundedPaymentTotal))],
        solution: 'With a monthly rate of ' + i + ' and ' + n + ' payments, use P × i ÷ [1 − (1 + i)<sup>−N</sup>]. The formula gives about $' +
          fmt(payment, 6) + ' per month, or ' + money(payment) + ' to the nearest cent. Multiply the payment by ' + n +
          ' for total paid. Subtract the principal for interest, then divide each portion by total paid.' +
          result('Using the unrounded payment: ' + money(total) + ' total, ' + money(interest) + ' interest, ' +
            pct(share(principal, total)) + ' principal and ' + pct(share(interest, total)) + ' interest.') +
          result('Using the payment rounded to cents: ' + money(roundedPaymentTotal) + ' total, ' + money(roundedPaymentInterest) +
            ' interest, ' + pct(share(principal, roundedPaymentTotal)) + ' principal and ' +
            pct(share(roundedPaymentInterest, roundedPaymentTotal)) + ' interest.')
      };
    }),
    question('loan-choice', 'finance', 'Choosing a loan term', pick => {
      const short = pick([2, 3, 4, 5], 4), long = short + 3, principal = pick([12000, 17000, 21000], 18000);
      const i = 0.005, payment = years => loanPayment(principal, i, 12 * years);
      return {
        prompt: 'Compare two $' + fmt(principal) + ' loans at the same fixed 6% APR. One lasts ' + short +
          ' years and the other lasts ' + long + ' years. Both require monthly payments.',
        parts: [choice('Which describes the shorter loan?', 2,
          'Lower monthly payment and lower total interest', 'Higher monthly payment and higher total interest',
          'Higher monthly payment and lower total interest')],
        solution: 'The ' + short + '-year loan costs ' + money(payment(short)) + ' per month. The ' + long +
          '-year loan costs ' + money(payment(long)) + ' per month.' +
          result('Total interest is about ' + money(12 * short * payment(short) - principal) + ' on the shorter loan and ' +
          money(12 * long * payment(long) - principal) + ' on the longer loan.')
      };
    }),
    question('poll', 'data', 'Population, sample, parameter, and statistic', pick => {
      const count = pick([240, 320, 560, 720], 400), support = pick([45, 55, 60, 75], 65);
      return {
        prompt: 'A random sample of ' + count + ' city residents is asked whether they support extending library hours. ' + support + '% say yes.',
        parts: [choice('Population', 1, 'Only residents who support longer hours', 'All city residents', 'Only the people surveyed'),
          choice('Sample', 2, 'All city residents', 'Only the people who said yes', 'The ' + count + ' residents surveyed'),
          choice('Parameter', 0, 'The true percent of all city residents who support the change', 'The number of people surveyed', 'The percent of surveyed residents who say yes'),
          number('Sample statistic', support, 0, '% support')],
        solution: 'The population is everyone the study aims to describe. The sample is the group actually surveyed. The parameter is the unknown population proportion. The observed ' + support + '% is the sample statistic.'
      };
    }),
    question('bias', 'data', 'Leading questions and survey bias', () => ({
      prompt: 'A campus survey asks, “Should the university finally fix its unfair parking rules?” What feature of the survey most directly threatens the result?',
      parts: [choice('Survey issue', 2, 'The answer will be a category', 'The question concerns public opinion', 'The wording steers respondents toward agreement')],
      solution: 'Words such as “finally” and “unfair” frame agreement as the desirable response. A neutral version could ask, “Do you support or oppose changing the university’s current parking rules?”'
    })),
    question('variable-type', 'data', 'Qualitative and quantitative variables', pick => {
      const [category, measurement] = pick([
        ['Primary mode of transportation', 'Minutes spent commuting'], ['Apartment ZIP code', 'Monthly rent'],
        ['Preferred phone brand', 'Hours of screen time'], ['Type of library card', 'Number of books borrowed']
      ], ['Student ID number', 'Number of classes taken']);
      return {
        prompt: 'Classify each variable by considering what its values represent.',
        parts: [choice(category, 0, 'Qualitative', 'Quantitative'), choice(measurement, 1, 'Qualitative', 'Quantitative')],
        solution: category + ' labels a category or identifies a person. ' + measurement + ' is a numerical measurement or count. Arithmetic on the latter has a meaningful interpretation.'
      };
    }),
    question('double-bars', 'data', 'Comparing groups in a double bar graph', pick => {
      const k = pick([0, 1, 2], 0);
      const rows = [
        [[1, 30, 40], [2, 55, 35], [3, 45, 50]],
        [[1, 45, 35], [2, 40, 45], [3, 30, 55]],
        [[1, 60, 35], [2, 35, 45], [3, 50, 55]]
      ][k];
      return {
        prompt: 'This chart shows attendance at morning and afternoon sessions over three days. Read the Day 3 afternoon and Day 2 morning values, then identify the day with the widest gap.',
        visual: chart({ xLabel: 'Day', yLabel: 'Attendance', xs: [0, 1, 2, 3, 4], ys: [0, 10, 20, 30, 40, 50, 60], points: [], bars: rows }),
        parts: [number('Day 3 afternoon', rows[2][2], 0, 'people'), number('Day 2 morning', rows[1][1], 0, 'people'),
          choice('Widest gap', [1, 2, 0][k], 'Day 1', 'Day 2', 'Day 3')],
        solution: 'Use the legend to identify each bar. The three absolute gaps are ' + rows.map(([, a, b]) => Math.abs(a - b)).join(', ') +
          ' people. Attendance counts alone leave the cause of the difference open.'
      };
    }),
    question('utility-share', 'data', 'Reading shares of a whole', pick => {
      const electric = pick([0, 1], 1);
      const rows = electric ? [['April', 14, 30, 56], ['May', 20, 30, 50], ['June', 17, 24, 59]] :
        [['April', 14, 56, 30], ['May', 20, 50, 30], ['June', 17, 59, 24]];
      return {
        prompt: 'The bars show each utility’s share of the monthly bill. Which utility accounted for more than half of the bill in exactly two months?',
        visual: utilityChart(rows),
        parts: [choice('Utility', electric ? 2 : 1, 'Water', 'Gas', 'Electric', 'No utility')],
        solution: (electric ? 'Electric' : 'Gas') + ' accounts for 56% in April and 59% in June. Its 50% share in May is exactly half.'
      };
    }),
    question('correlation', 'data', 'Direction and strength of correlation', pick => {
      const offset = pick([0, 1, 2], 1), upward = pick([true, false], true);
      const near = [2, 4, 4, 6, 8, 8, 9].map((y, j) => [j + 1, upward ? y + offset : 12 - y - offset]);
      const loose = [[1, 9], [2, 4], [3, 8], [4, 3], [5, 7], [6, 2], [7, 6]]
        .map(([x, y]) => [x, upward ? y + offset : 12 - y - offset]);
      const options = ['Strong positive', 'Weak positive', 'Strong negative', 'Weak negative', 'No clear correlation'];
      return {
        prompt: 'Classify each scatterplot by direction and strength. Then choose the conclusion the plots support.',
        visual: '<div class="fr-chart-pair"><div><strong>Plot A</strong>' +
          chart({ xLabel: 'Input', yLabel: 'Outcome', xs: [0, 2, 4, 6, 8], ys: [0, 3, 6, 9, 12], points: near }) +
          '</div><div><strong>Plot B</strong>' +
          chart({ xLabel: 'Input', yLabel: 'Outcome', xs: [0, 2, 4, 6, 8], ys: [0, 3, 6, 9, 12], points: loose }) + '</div></div>',
        parts: [choice('Plot A', upward ? 0 : 2, ...options), choice('Plot B', upward ? 3 : 1, ...options),
          choice('Supported conclusion', 2, 'The input causes the outcome in both plots',
            'Every point must follow the trend', 'The plots describe tendencies between the variables')],
        solution: 'In Plot A the points lie close to an ' + (upward ? 'upward' : 'downward') +
          ' line. Plot B has a looser ' + (upward ? 'downward' : 'upward') +
          ' pattern. Correlation describes how values tend to vary together. Establishing causation requires other evidence.'
      };
    }),
    question('center-even', 'stats', 'Mean, median, mode, and range', pick => {
      const k = pick([0, 2, 4, 6], 0), data = [12, 7, 9, 16, 7, 11, 7, 15].map(x => x + k);
      const mean = sum(data) / data.length, median = 10 + k, mode = 7 + k;
      return {
        prompt: 'Use these eight service times in minutes. Find the mean to two decimals, the median, mode, and range. Data: ' + data.join(', ') + '.',
        parts: [number('Mean', mean, 2), number('Median', median), number('Mode', mode), number('Range', 9)],
        solution: 'The sum is ' + sum(data) + ', so the mean is ' + fmt(mean, 2) + '. Sorted data: ' +
          data.slice().sort((a, b) => a - b).join(', ') + '. Average the fourth and fifth values for a median of ' + median +
          '. The most frequent value is ' + mode + '. The maximum minus the minimum is 9 minutes.'
      };
    }),
    question('center-odd', 'stats', 'Mean and median with an odd number of values', pick => {
      const k = pick([1, 3, 6, 9], 0), data = [15, 8, 13, 11, 14, 9, 14].map(x => x + k);
      return {
        prompt: 'Find the mean and median of these counts, and compare the two. Data: ' + data.join(', ') + '.',
        parts: [number('Mean', 12 + k), number('Median', 13 + k),
          choice('Comparison', 0, 'Mean is less than median', 'Mean equals median', 'Mean is greater than median')],
        solution: 'Divide the sum, ' + sum(data) + ', by 7. Sort the counts and take the fourth one as the median.' +
          result('Mean = ' + (12 + k) + '. Median = ' + (13 + k) + '.')
      };
    }),
    question('deviation', 'stats', 'Standard deviation', pick => {
      const mid = pick([12, 18, 22, 30], 16), a = pick([2, 3, 4], 3), b = a + 3;
      const data = [mid + a, mid - b, mid, mid + b, mid - a], ss = 2 * (a ** 2 + b ** 2);
      return {
        prompt: 'Use the data ' + data.join(', ') + '. Treat the five values as a sample and compute its standard deviation. Then compute the population standard deviation if these same values were the entire population. Round both to one decimal place.',
        parts: [number('Sample standard deviation', Math.sqrt(ss / 4), 1),
          number('Population standard deviation', Math.sqrt(ss / 5), 1)],
        solution: 'The mean is ' + mid + '. The sum of the squared deviations is ' + ss + '.' +
          result('Sample s = √(' + ss + ' ÷ 4) ≈ ' + fmt(Math.sqrt(ss / 4), 1) +
          '. Population σ = √(' + ss + ' ÷ 5) ≈ ' + fmt(Math.sqrt(ss / 5), 1) + '.')
      };
    }),
    question('normal-rule', 'stats', 'The 68–95–99.7 rule', pick => {
      const mean = pick([40, 55, 72, 86], 70), sd = pick([4, 5, 7, 8], 6), count = pick([1, 2, 3], 2);
      const inside = [68, 95, 99.7][count - 1];
      return {
        prompt: 'Daily travel times are approximately normal with mean ' + mean + ' minutes and standard deviation ' + sd +
          ' minutes. Use the empirical rule to estimate the percent between ' + (mean - count * sd) + ' and ' +
          (mean + count * sd) + ' minutes, and the percent above the upper endpoint. Give up to two decimal places.',
        parts: [number('Between the endpoints', inside, 2, '%'), number('Above the upper endpoint', (100 - inside) / 2, 2, '%')],
        solution: 'The endpoints are ' + count + ' standard deviation' + (count === 1 ? '' : 's') +
          ' from the mean. The remaining area is split equally between the two tails.' +
          result(pct(inside, inside % 1 ? 1 : 0) + ' in the middle and ' + pct((100 - inside) / 2, 2) + ' in the upper tail.')
      };
    }),
    question('normal-percentile', 'stats', 'Standard scores and percentiles', pick => {
      const mean = pick([45, 50, 65, 80], 60), sd = pick([4, 6, 8, 10], 8);
      const lookup = [[-1, 15.87], [-0.5, 30.85], [0, 50], [0.5, 69.15], [1, 84.13]];
      const [z, p] = pick(lookup, lookup[1]), [z2, p2] = pick(lookup.filter(([value]) => value !== z), lookup[3]);
      return {
        prompt: 'Scores are normally distributed with mean ' + mean + ' and standard deviation ' + sd +
          '. For scores of ' + (mean + z * sd) + ' and ' + (mean + z2 * sd) +
          ', calculate each z-score and use the table to find its percentile.',
        visual: table(['z-score', 'Percentile'], lookup),
        parts: [number('First z-score', z, 2), number('First percentile', p, 2, '%'),
          number('Second z-score', z2, 2), number('Second percentile', p2, 2, '%')],
        solution: 'Subtract the mean and divide by the standard deviation. The table gives the percentage below each standard score.' +
          result('First: z = ' + z + ', percentile ' + p + '. Second: z = ' + z2 + ', percentile ' + p2 + '.')
      };
    }),
    question('normal-reality', 'stats', 'Checking a normal model against reality', pick => {
      const mean = pick([4, 7, 12], 6), sd = mean + 1;
      return {
        prompt: 'A model describes the length of a checkout wait as normally distributed with mean ' + mean +
          ' minutes and standard deviation ' + sd + ' minutes. What is the strongest reason to question this model?',
        parts: [choice('Model concern', 1, 'A normal distribution requires a mean of zero',
          'It assigns substantial probability to impossible negative wait times', 'Time measurements cannot have a standard deviation')],
        solution: 'One standard deviation below the mean is −1 minute. A normal model places about 16% of observations below that point, so it assigns substantial probability to negative waits.'
      };
    }),
    question('function', 'functions', 'Identifying a function and its variables', () => ({
      prompt: 'Each bag of coffee in a shop has a unique inventory number and one listed price. Some bags share the same price. The shop also sells loose coffee at a fixed price per kilogram.',
      parts: [choice('Which input and output give a function for the inventory list?', 0,
        'Inventory number → listed price', 'Listed price → inventory number', 'Both directions'),
      choice('For loose coffee, what happens to total price as weight increases?', 2,
        'Price stays constant', 'Price decreases', 'Price increases')],
      solution: 'Each inventory number determines one price, so number is the independent variable. A price may correspond to several inventory numbers. At a fixed positive price per kilogram, multiplying by greater weight gives a higher total price.'
    })),
    question('domain', 'functions', 'Domain, range, and a graph of a table', pick => {
      const k = pick([0, 2, 4], 0), rows = [[2, 6 + k], [4, 12 + k], [6, 22 + k], [8, 36 + k], [10, 54 + k]];
      return {
        prompt: 'The table gives braking distance at five test speeds. Identify the input, the domain and range bounds of the tabulated data, and how the output changes.',
        visual: table(['Speed (m/s)', 'Braking distance (m)'], rows),
        parts: [choice('Independent variable', 1, 'Braking distance', 'Speed'),
          number('Minimum input', 2), number('Maximum input', 10), number('Minimum output', 6 + k), number('Maximum output', 54 + k),
          choice('Shape of the graph with speed on the horizontal axis', 2, 'Decreasing', 'Increasing at a constant rate', 'Increasing at a faster rate')],
        solution: 'The domain contains the five tested speeds. The range contains the five recorded distances. The successive distance increases are 6, 10, 14, and 18 meters for equal speed increments.' +
          chart({ xLabel: 'Speed (m/s)', yLabel: 'Distance (m)', xs: [0, 2, 4, 6, 8, 10], ys: [0, 15, 30, 45, 60], points: rows, line: true })
      };
    }),
    model('graph-table', 'functions', 'Graphing data that change direction', pick => {
      const shift = pick([0, 2, 5], 0), rows = [[1, 50], [2, 45], [3, 55], [4, 70], [5, 80], [6, 80], [7, 65]]
        .map(([x, y]) => [x, y + shift]);
      return {
        prompt: 'On paper, graph the weekly high temperatures in the table. Label both axes, then state the intervals over which temperature rises, falls, or stays constant. Connect consecutive points to show the changes.',
        visual: table(['Week', 'High temperature (°F)'], rows),
        solution: 'Use week as the horizontal axis and temperature as the vertical axis. It falls during weeks 1–2, rises during weeks 2–5, stays constant during weeks 5–6, then falls during weeks 6–7.' +
          chart({ xLabel: 'Week', yLabel: 'Temperature (°F)', xs: [1, 2, 3, 4, 5, 6, 7], ys: [40, 50, 60, 70, 80, 90], points: rows, line: true })
      };
    }),
    question('line-graph', 'functions', 'Reading a line graph and its slope', pick => {
      const m = pick([0.5, 0.75, 1], 0.75), start = pick([1, 2, 3], 1), end = start + 4 * m;
      return {
        prompt: 'The graph tracks water depth in a tank. Describe the trend, find the slope to two decimal places, and identify a condition under which this model is reasonable.',
        visual: chart({ xLabel: 'Time (hours)', yLabel: 'Depth (inches)', xs: [0, 1, 2, 3, 4], ys: [0, 2, 4, 6, 8],
          points: [[0, start], [4, end]], line: true }),
        parts: [choice('Trend', 1, 'Depth is constant', 'Depth increases steadily', 'Depth falls steadily'),
          number('Slope', m, 2, 'inches per hour'),
          choice('When is a line a good model?', 0, 'While the depth changes at a constant rate',
            'While the depth increases by a constant percentage', 'While the depth rises and falls repeatedly')],
        solution: 'A line has a constant rate of change. The depth increases by ' + fmt(end - start) + ' inches in four hours.' +
          result('Slope = (' + end + ' − ' + start + ') ÷ (4 − 0) = ' + fmt(m, 2) + ' inches per hour.')
      };
    }),
    question('line-model', 'functions', 'Building a linear model and interpolating', pick => {
      const h1 = pick([16, 21, 26], 21), gap = pick([20, 30, 40], 40), h2 = h1 + gap,
        base = pick([380, 420, 460], 460), m = pick([2.2, 2.8, 3.4, 4.6], 3.4), target = h1 + gap / 2 + 3;
      return {
        prompt: 'At ' + h1 + ' hours of training the mean score is ' + fmt(base + m * h1, 1) + '. At ' + h2 +
          ' hours it is ' + fmt(base + m * h2, 1) + '. Find the slope and intercept of S = mt + b and predict the mean at ' + target +
          ' hours. Give the slope and prediction to one decimal place.',
        parts: [number('Slope m', m, 1, 'points per hour'), number('Intercept b', base, 0, 'points'),
          number('Predicted score', base + m * target, 1, 'points')],
        solution: 'The slope is the score difference divided by ' + gap + ' hours. Substitute either point into S = mt + b to get b.' +
          result('S = ' + m + 't + ' + base + '. At t = ' + target + ', the predicted score is ' + fmt(base + m * target, 1) + '. This is interpolation because the target is between the observed inputs.')
      };
    }),
    question('linear-percent', 'functions', 'Linear change in percentages', pick => {
      const start = pick([12, 21, 27, 36], 26), change = pick([5, 7, 9, 13], 9), years = pick([4, 5, 8], 6);
      return {
        prompt: 'At t = 0, ' + start + '% of households used a service. At t = ' + years + ', ' + (start + change) +
          '% used it. Find the coefficients of the linear model P = mt + b, where P is written as a percentage. Round m to two decimals.',
        parts: [number('Slope m', change / years, 2, 'percentage points per year'), number('Intercept b', start, 0, '%')],
        solution: 'P starts at ' + start + ' when t = 0. It changes by ' + change + ' percentage points over ' + years + ' years.' +
          result('P = ' + start + ' + (' + change + ' ÷ ' + years + ')t.')
      };
    }),
    question('extrapolation', 'functions', 'Extrapolation and model limits', pick => {
      const start = pick([2, 3, 4], 2), rate = pick([5, 7, 9], 8), target = pick([10, 12, 15], 12);
      return {
        prompt: 'A young plant is ' + start + ' inches tall at week 0 and ' + (start + rate * 2) +
          ' inches tall at week 2. A linear model fits those observations. Use it to predict the height at week ' + target + ' and assess the estimate.',
        parts: [number('Predicted height', start + rate * target, 0, 'inches'),
          choice('Assessment', 1, 'This is interpolation', 'This is extrapolation, and growth may slow or stop', 'A linear model proves the plant grows forever')],
        solution: 'The slope is ' + rate + ' inches per week. The model H = ' + start + ' + ' + rate +
          't predicts ' + (start + rate * target) + ' inches. That week lies well beyond the measured period, where growing conditions and the plant’s maturity could change the rate.'
      };
    }),
    question('exp-table', 'functions', 'Writing and tabulating an exponential function', pick => {
      const start = pick([1200, 1500, 2050, 2700], 1800), loss = pick([2, 3, 5, 7], 4), factor = 1 - loss / 100;
      return {
        prompt: 'A park starts with ' + fmt(start) + ' trees and loses ' + loss +
          '% of its trees each year. Write the model Q = Q₀b<sup>t</sup> by finding Q₀ and b. Fill in the model values at t = 1, 2, and 3 to the nearest tree. Round only after each full calculation.',
        parts: [number('Initial value Q₀', start), number('Factor b', factor, 2),
          ...[1, 2, 3].map(t => number('Year ' + t, start * factor ** t, 0, 'trees'))],
        solution: 'A loss of ' + loss + '% leaves ' + (100 - loss) + '% each year, so Q = ' + start + ' × ' + factor +
          '<sup>t</sup>.' + table(['Year', 'Predicted trees'], [0, 1, 2, 3].map(t => [t, fmt(start * factor ** t)]))
      };
    }),
    question('inflation', 'functions', 'Inflation over a date interval', pick => {
      const baseYear = pick([2012, 2014, 2017, 2021], 2015), years = pick([3, 5, 6, 8], 7);
      const price = pick([52, 78, 96, 125], 84), rate = pick([1.5, 2.4, 2.8, 3.5], 2.2);
      const factor = 1 + rate / 100, adjusted = price * factor ** years;
      return {
        prompt: 'A basket of supplies cost $' + price + ' in ' + baseYear + '. If the price rose by ' + rate +
          '% each year, estimate the cost in ' + (baseYear + years) + ' to the nearest cent.',
        parts: [number('Elapsed years', years), number('New price', adjusted, 2, 'dollars')],
        solution: 'Find elapsed time by subtracting the years. Apply the same growth factor once for each elapsed year.' +
          result('$' + price + ' × ' + factor + '<sup>' + years + '</sup> ≈ ' + money(adjusted) + '.')
      };
    })
  ];

  return { topics, bank };
})();
