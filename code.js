'use strict';

/* =========================================================================
   Algo Compare — client-side sorting / searching / analysis playground.
   All algorithms operate on copies of the parsed dataset; nothing here
   mutates user input, and no HTML is built from raw user strings.
   ========================================================================= */

(function () {
  var MAX_ELEMENTS = 5000; // keeps even O(n^2) algorithms responsive in-browser
  var BUBBLE_WARN_THRESHOLD = 1500;
  var DISPLAY_LIMIT = 300; // max numbers rendered before truncating output
  var VISUALIZE_MAX = 120; // above this size, skip step-by-step animation
  var BAR_LABEL_MAX = 40; // above this many bars, numeric labels would overlap
  var SPEED_DELAYS = { fast: 8, normal: 30, slow: 90 };

  var dataInput, searchTarget, resultContent, copyBtn, actionButtons;
  var visualizerEl, animateToggle, speedSelect;
  var lastResultText = '';
  var animationToken = 0; // invalidates in-flight animations when superseded

  document.addEventListener('DOMContentLoaded', init);

  function init() {
    dataInput = document.getElementById('data-input');
    searchTarget = document.getElementById('search-target');
    resultContent = document.getElementById('result-content');
    copyBtn = document.getElementById('copy-btn');
    visualizerEl = document.getElementById('visualizer');
    animateToggle = document.getElementById('animate-toggle');
    speedSelect = document.getElementById('speed-select');
    actionButtons = Array.prototype.slice.call(document.querySelectorAll('[data-action]'));

    document.querySelectorAll('[data-sample]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        dataInput.value = buildSample(btn.getAttribute('data-sample'));
        dataInput.focus();
      });
    });

    document.getElementById('clear-btn').addEventListener('click', function () {
      dataInput.value = '';
      searchTarget.value = '';
      hideVisualizer();
      showPlaceholder();
      dataInput.focus();
    });

    actionButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        runAction(btn.getAttribute('data-action'));
      });
    });

    searchTarget.addEventListener('keydown', function (evt) {
      if (evt.key === 'Enter') {
        evt.preventDefault();
        runAction('linear-search');
      }
    });

    copyBtn.addEventListener('click', copyResult);
  }

  /* ------------------------------- Actions ------------------------------- */

  function runAction(action) {
    var parsed = parseInput(dataInput.value);
    if (parsed.errors.length) {
      renderError(parsed.errors[0]);
      return;
    }

    setBusy(true);
    // Yield to the browser once so button state / "Computing…" can paint
    // before any potentially heavy synchronous algorithm work runs.
    window.setTimeout(function () {
      dispatch(action, parsed.values, function () { setBusy(false); });
    }, 0);
  }

  // Every branch of dispatch MUST eventually call `done()` exactly once —
  // immediately for synchronous results, or after animation completes.
  function dispatch(action, values, done) {
    switch (action) {
      case 'merge':
        return runSort('Merge Sort', 'O(n log n)', 'O(n)', mergeSort, mergeSortVisualized, values, done);
      case 'quick':
        return runSort('Quick Sort', 'O(n log n) average, O(n²) worst-case', 'O(log n)', quickSort, quickSortVisualized, values, done);
      case 'bubble':
        return runSort('Bubble Sort', 'O(n²), O(n) best-case', 'O(1)', bubbleSort, bubbleSortVisualized, values, done);
      case 'compare':
        hideVisualizer();
        runCompareAll(values);
        return done();
      case 'linear-search':
        hideVisualizer();
        runLinearSearch(values);
        return done();
      case 'binary-search':
        hideVisualizer();
        runBinarySearch(values);
        return done();
      case 'minmax':
        hideVisualizer();
        runMinMax(values);
        return done();
      case 'analyze':
        hideVisualizer();
        runAnalyze(values);
        return done();
      default:
        renderError('Unknown action.');
        return done();
    }
  }

  function runSort(name, timeComplexity, spaceComplexity, sortFn, visualizedFn, values, done) {
    if (values.length === 0) {
      renderError('Please enter at least one number to sort.');
      return done();
    }

    var warning = name === 'Bubble Sort' && values.length > BUBBLE_WARN_THRESHOLD
      ? 'Large dataset — Bubble Sort is O(n²) and may take a moment.'
      : null;

    var start = performance.now();
    var sorted = sortFn(values);
    var elapsed = performance.now() - start;

    function showFinal() {
      var block = createResultBlock(name);
      appendBadges(block, [
        badge('Time: ' + timeComplexity),
        badge('Space: ' + spaceComplexity),
        badge(formatTime(elapsed), 'badge-time')
      ]);
      if (warning) appendNote(block, warning, 'badge-danger');
      appendLabel(block, 'Original (' + values.length + ' values)');
      appendArrayOutput(block, values);
      appendLabel(block, 'Sorted');
      appendArrayOutput(block, sorted);

      renderBlock(block, formatArrayText(sorted));
      done();
    }

    if (animateToggle.checked && values.length > 1 && values.length <= VISUALIZE_MAX) {
      visualizerEl.hidden = false;
      var frames = visualizedFn(values).frames;
      playFrames(frames, showFinal);
    } else {
      hideVisualizer();
      showFinal();
    }
  }

  function runCompareAll(values) {
    if (values.length === 0) return renderError('Please enter at least one number to compare.');

    var algorithms = [
      { name: 'Merge Sort', time: 'O(n log n)', space: 'O(n)', fn: mergeSort },
      { name: 'Quick Sort', time: 'O(n log n) avg', space: 'O(log n)', fn: quickSort },
      { name: 'Bubble Sort', time: 'O(n²)', space: 'O(1)', fn: bubbleSort }
    ];

    var reference = values.slice().sort(function (a, b) { return a - b; });
    var rows = algorithms.map(function (algo) {
      var start = performance.now();
      var sorted = algo.fn(values);
      var elapsed = performance.now() - start;
      return {
        name: algo.name,
        time: algo.time,
        space: algo.space,
        elapsed: elapsed,
        correct: arraysEqual(sorted, reference)
      };
    });

    var block = createResultBlock('Compare All Sorts');
    if (values.length > BUBBLE_WARN_THRESHOLD) {
      appendNote(block, 'Large dataset — Bubble Sort timing may be noticeably slower.', 'badge-danger');
    }
    appendLabel(block, 'Dataset size: ' + values.length + ' values');

    var table = document.createElement('table');
    table.className = 'result-table';
    var thead = document.createElement('thead');
    thead.innerHTML = '';
    var headRow = document.createElement('tr');
    ['Algorithm', 'Time complexity', 'Space complexity', 'Execution time', 'Result'].forEach(function (label) {
      var th = document.createElement('th');
      th.textContent = label;
      headRow.appendChild(th);
    });
    thead.appendChild(headRow);
    table.appendChild(thead);

    var tbody = document.createElement('tbody');
    var fastest = rows.reduce(function (min, r) { return r.elapsed < min.elapsed ? r : min; }, rows[0]);
    rows.forEach(function (row) {
      var tr = document.createElement('tr');
      [row.name, row.time, row.space].forEach(function (val) {
        var td = document.createElement('td');
        td.textContent = val;
        tr.appendChild(td);
      });
      var timeTd = document.createElement('td');
      timeTd.textContent = formatTime(row.elapsed) + (row === fastest ? ' ⚡ fastest' : '');
      tr.appendChild(timeTd);
      var resultTd = document.createElement('td');
      resultTd.textContent = row.correct ? '✓ correct' : '✗ mismatch';
      resultTd.style.color = row.correct ? 'var(--color-success)' : 'var(--color-danger)';
      tr.appendChild(resultTd);
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    block.appendChild(table);

    renderBlock(block, rows.map(function (r) {
      return r.name + ': ' + formatTime(r.elapsed);
    }).join('\n'));
  }

  function runLinearSearch(values) {
    if (values.length === 0) return renderError('Please enter at least one number before searching.');
    var target = parseSingleNumber(searchTarget.value);
    if (target.error) return renderError(target.error);

    var start = performance.now();
    var index = linearSearch(values, target.value);
    var elapsed = performance.now() - start;

    var block = createResultBlock('Linear Search');
    appendBadges(block, [
      badge('Time: O(n)'), badge('Space: O(1)'), badge(formatTime(elapsed), 'badge-time')
    ]);
    var found = index !== -1;
    appendNote(block, found
      ? 'Value ' + target.value + ' found at index ' + index + ' (0-based).'
      : 'Value ' + target.value + ' was not found in the dataset.',
      found ? 'badge-success' : 'badge-danger');
    appendLabel(block, 'Searched within');
    appendArrayOutput(block, values);

    renderBlock(block, found ? 'Found at index ' + index : 'Not found');
  }

  function runBinarySearch(values) {
    if (values.length === 0) return renderError('Please enter at least one number before searching.');
    var target = parseSingleNumber(searchTarget.value);
    if (target.error) return renderError(target.error);

    var sortedValues = mergeSort(values);
    var start = performance.now();
    var index = binarySearch(sortedValues, target.value);
    var elapsed = performance.now() - start;

    var block = createResultBlock('Binary Search');
    appendBadges(block, [
      badge('Time: O(log n)'), badge('Space: O(1)'), badge(formatTime(elapsed), 'badge-time')
    ]);
    var found = index !== -1;
    appendNote(block, 'Binary search requires sorted data — the dataset was sorted first.', null);
    appendNote(block, found
      ? 'Value ' + target.value + ' found at index ' + index + ' of the sorted array.'
      : 'Value ' + target.value + ' was not found in the dataset.',
      found ? 'badge-success' : 'badge-danger');
    appendLabel(block, 'Sorted dataset used for the search');
    appendArrayOutput(block, sortedValues);

    renderBlock(block, found ? 'Found at sorted index ' + index : 'Not found');
  }

  function runMinMax(values) {
    if (values.length === 0) return renderError('Please enter at least one number to analyze.');
    var start = performance.now();
    var result = findMinMax(values);
    var elapsed = performance.now() - start;

    var block = createResultBlock('Minimum / Maximum');
    appendBadges(block, [badge('Time: O(n)'), badge('Space: O(1)'), badge(formatTime(elapsed), 'badge-time')]);
    appendStatGrid(block, [
      { label: 'Minimum', value: result.min },
      { label: 'Maximum', value: result.max },
      { label: 'Count', value: values.length }
    ]);

    renderBlock(block, 'Min: ' + result.min + ', Max: ' + result.max);
  }

  function runAnalyze(values) {
    if (values.length === 0) return renderError('Please enter at least one number to analyze.');
    var start = performance.now();
    var stats = analyzeData(values);
    var elapsed = performance.now() - start;

    var block = createResultBlock('Dataset Analysis');
    appendBadges(block, [badge('Time: O(n)'), badge('Space: O(n)'), badge(formatTime(elapsed), 'badge-time')]);
    appendStatGrid(block, [
      { label: 'Count', value: stats.count },
      { label: 'Sum', value: formatNumber(stats.sum) },
      { label: 'Average', value: formatNumber(stats.average) },
      { label: 'Minimum', value: stats.min },
      { label: 'Maximum', value: stats.max },
      { label: 'Unique values', value: stats.uniqueCount },
      { label: 'Duplicates', value: stats.duplicateCount },
      { label: 'Already sorted?', value: stats.isSorted ? 'Yes' : 'No' }
    ]);

    renderBlock(block, 'Count: ' + stats.count + ', Sum: ' + stats.sum + ', Avg: ' + formatNumber(stats.average));
  }

  /* ---------------------------- Parsing / input --------------------------- */

  function parseInput(raw) {
    var trimmed = (raw || '').trim();
    if (!trimmed) return { values: [], errors: ['Please enter at least one number.'] };

    var tokens = trimmed.split(',').map(function (t) { return t.trim(); }).filter(function (t) { return t.length > 0; });
    if (tokens.length === 0) return { values: [], errors: ['Please enter at least one number.'] };
    if (tokens.length > MAX_ELEMENTS) {
      return { values: [], errors: ['Too many values (' + tokens.length + '). Maximum allowed is ' + MAX_ELEMENTS + '.'] };
    }

    var values = [];
    var invalid = [];
    tokens.forEach(function (tok, idx) {
      var num = Number(tok);
      if (!Number.isFinite(num)) {
        invalid.push('"' + tok + '" (position ' + (idx + 1) + ')');
      } else {
        values.push(num);
      }
    });

    if (invalid.length > 0) {
      var shown = invalid.slice(0, 5).join(', ');
      var extra = invalid.length > 5 ? ' and ' + (invalid.length - 5) + ' more' : '';
      return { values: [], errors: ['Invalid number(s): ' + shown + extra + '. Use only numeric values separated by commas.'] };
    }

    return { values: values, errors: [] };
  }

  function parseSingleNumber(raw) {
    var trimmed = (raw || '').trim();
    if (!trimmed) return { error: 'Enter a value in the search box first.' };
    var num = Number(trimmed);
    if (!Number.isFinite(num)) return { error: '"' + trimmed + '" is not a valid number to search for.' };
    return { value: num };
  }

  function buildSample(type) {
    switch (type) {
      case 'random':
        return Array.from({ length: 12 }, function () { return Math.floor(Math.random() * 100) + 1; }).join(', ');
      case 'sorted':
        return '2, 5, 9, 14, 21, 30, 42, 55, 69, 84';
      case 'reversed':
        return '84, 69, 55, 42, 30, 21, 14, 9, 5, 2';
      case 'duplicates':
        return '4, 8, 2, 8, 15, 4, 23, 15, 42, 4';
      default:
        return '';
    }
  }

  /* -------------------------------- Algorithms ------------------------------ */

  // `frames`, when provided, gets a snapshot pushed on every meaningful step
  // (comparison or write) so the caller can replay the sort visually.
  function pushFrame(frames, arr, compareIdx, swapIdx) {
    if (!frames) return;
    frames.push({ array: arr.slice(), compare: compareIdx || [], swap: swapIdx || [] });
  }

  function mergeCore(arr, l, m, r, frames) {
    var left = arr.slice(l, m + 1);
    var right = arr.slice(m + 1, r + 1);
    var i = 0, j = 0, k = l;
    while (i < left.length && j < right.length) {
      pushFrame(frames, arr, [l + i, m + 1 + j], []);
      if (left[i] <= right[j]) { arr[k] = left[i]; i++; } else { arr[k] = right[j]; j++; }
      pushFrame(frames, arr, [], [k]);
      k++;
    }
    while (i < left.length) { arr[k] = left[i]; pushFrame(frames, arr, [], [k]); i++; k++; }
    while (j < right.length) { arr[k] = right[j]; pushFrame(frames, arr, [], [k]); j++; k++; }
  }

  function mergeSortCore(arr, l, r, frames) {
    if (l >= r) return;
    var m = l + Math.floor((r - l) / 2);
    mergeSortCore(arr, l, m, frames);
    mergeSortCore(arr, m + 1, r, frames);
    mergeCore(arr, l, m, r, frames);
  }

  function mergeSort(input) {
    var arr = input.slice();
    if (arr.length > 1) mergeSortCore(arr, 0, arr.length - 1, null);
    return arr;
  }

  function mergeSortVisualized(input) {
    var arr = input.slice();
    var frames = [];
    pushFrame(frames, arr, [], []);
    if (arr.length > 1) mergeSortCore(arr, 0, arr.length - 1, frames);
    pushFrame(frames, arr, [], []);
    return { result: arr, frames: frames };
  }

  function swap(arr, i, j) {
    var tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }

  function partitionCore(arr, low, high, frames) {
    // Randomized pivot avoids the classic O(n^2) worst case on
    // already-sorted or reverse-sorted input.
    var randomIndex = low + Math.floor(Math.random() * (high - low + 1));
    swap(arr, randomIndex, high);
    var pivot = arr[high];
    var i = low - 1;
    for (var j = low; j < high; j++) {
      pushFrame(frames, arr, [j, high], []);
      if (arr[j] < pivot) {
        i++;
        swap(arr, i, j);
        pushFrame(frames, arr, [], [i, j]);
      }
    }
    swap(arr, i + 1, high);
    pushFrame(frames, arr, [], [i + 1, high]);
    return i + 1;
  }

  function quickSortCore(arr, frames) {
    if (arr.length <= 1) return;
    // Iterative implementation with an explicit stack avoids call-stack
    // overflow on large inputs.
    var stack = [[0, arr.length - 1]];
    while (stack.length) {
      var range = stack.pop();
      var low = range[0], high = range[1];
      if (low >= high) continue;
      var pivotIndex = partitionCore(arr, low, high, frames);
      stack.push([low, pivotIndex - 1]);
      stack.push([pivotIndex + 1, high]);
    }
  }

  function quickSort(input) {
    var arr = input.slice();
    quickSortCore(arr, null);
    return arr;
  }

  function quickSortVisualized(input) {
    var arr = input.slice();
    var frames = [];
    pushFrame(frames, arr, [], []);
    quickSortCore(arr, frames);
    pushFrame(frames, arr, [], []);
    return { result: arr, frames: frames };
  }

  function bubbleSortCore(arr, frames) {
    var n = arr.length;
    for (var i = 0; i < n - 1; i++) {
      var swapped = false;
      for (var j = 0; j < n - i - 1; j++) {
        pushFrame(frames, arr, [j, j + 1], []);
        if (arr[j] > arr[j + 1]) {
          swap(arr, j, j + 1);
          swapped = true;
          pushFrame(frames, arr, [], [j, j + 1]);
        }
      }
      if (!swapped) break; // already sorted — stop early
    }
  }

  function bubbleSort(input) {
    var arr = input.slice();
    bubbleSortCore(arr, null);
    return arr;
  }

  function bubbleSortVisualized(input) {
    var arr = input.slice();
    var frames = [];
    pushFrame(frames, arr, [], []);
    bubbleSortCore(arr, frames);
    pushFrame(frames, arr, [], []);
    return { result: arr, frames: frames };
  }

  function linearSearch(arr, target) {
    for (var i = 0; i < arr.length; i++) {
      if (arr[i] === target) return i;
    }
    return -1;
  }

  function binarySearch(sortedArr, target) {
    var low = 0, high = sortedArr.length - 1;
    while (low <= high) {
      var mid = low + Math.floor((high - low) / 2);
      if (sortedArr[mid] === target) return mid;
      if (sortedArr[mid] < target) low = mid + 1;
      else high = mid - 1;
    }
    return -1;
  }

  function findMinMax(arr) {
    var min = arr[0], max = arr[0];
    for (var i = 1; i < arr.length; i++) {
      if (arr[i] < min) min = arr[i];
      if (arr[i] > max) max = arr[i];
    }
    return { min: min, max: max };
  }

  function analyzeData(arr) {
    var count = arr.length;
    var sum = 0;
    var seen = new Set();
    var duplicateCount = 0;
    var isSorted = true;

    for (var i = 0; i < arr.length; i++) {
      sum += arr[i];
      if (seen.has(arr[i])) duplicateCount++; else seen.add(arr[i]);
      if (i > 0 && arr[i] < arr[i - 1]) isSorted = false;
    }

    var minMax = findMinMax(arr);
    return {
      count: count,
      sum: sum,
      average: sum / count,
      min: minMax.min,
      max: minMax.max,
      uniqueCount: seen.size,
      duplicateCount: duplicateCount,
      isSorted: isSorted
    };
  }

  function arraysEqual(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  /* -------------------------------- Rendering -------------------------------- */

  function hideVisualizer() {
    animationToken++; // invalidate any animation still in flight
    visualizerEl.hidden = true;
    visualizerEl.innerHTML = '';
  }

  function renderBarsFrame(arr, compareIdx, swapIdx, isFinal) {
    visualizerEl.innerHTML = '';
    if (arr.length === 0) return;
    var max = arr[0], min = arr[0];
    for (var i = 1; i < arr.length; i++) {
      if (arr[i] > max) max = arr[i];
      if (arr[i] < min) min = arr[i];
    }
    var range = max - min || 1;
    var showLabels = arr.length <= BAR_LABEL_MAX;
    var fragment = document.createDocumentFragment();
    arr.forEach(function (value, idx) {
      var bar = document.createElement('div');
      bar.className = 'bar';
      var pct = ((value - min) / range) * 80 + 8;
      bar.style.height = pct + '%';
      if (compareIdx.indexOf(idx) !== -1) bar.classList.add('bar-compare');
      if (swapIdx.indexOf(idx) !== -1) bar.classList.add('bar-swap');
      if (isFinal) bar.classList.add('bar-done');
      if (showLabels) {
        var label = document.createElement('span');
        label.className = 'bar-value';
        label.textContent = formatNumber(value);
        bar.appendChild(label);
      }
      fragment.appendChild(bar);
    });
    visualizerEl.appendChild(fragment);
  }

  function playFrames(frames, onComplete) {
    var token = ++animationToken;
    var delay = SPEED_DELAYS[speedSelect.value] || SPEED_DELAYS.normal;
    var i = 0;

    function tick() {
      if (token !== animationToken) return; // superseded by a newer action
      if (i >= frames.length) {
        onComplete();
        return;
      }
      var frame = frames[i];
      renderBarsFrame(frame.array, frame.compare, frame.swap, i === frames.length - 1);
      i++;
      window.setTimeout(tick, delay);
    }

    tick();
  }

  function setBusy(isBusy) {
    actionButtons.forEach(function (btn) { btn.disabled = isBusy; });
    if (isBusy) {
      resultContent.innerHTML = '';
      var p = document.createElement('p');
      p.className = 'placeholder';
      p.textContent = 'Computing…';
      resultContent.appendChild(p);
    }
  }

  function showPlaceholder() {
    resultContent.innerHTML = '';
    var p = document.createElement('p');
    p.className = 'placeholder';
    p.textContent = 'Enter a dataset above, then pick an action to see results here.';
    resultContent.appendChild(p);
    copyBtn.hidden = true;
  }

  function createResultBlock(title) {
    var block = document.createElement('div');
    block.className = 'result-block';
    var h4 = document.createElement('h4');
    h4.textContent = title;
    block.appendChild(h4);
    return block;
  }

  function badge(text, extraClass) {
    var span = document.createElement('span');
    span.className = 'badge' + (extraClass ? ' ' + extraClass : '');
    span.textContent = text;
    return span;
  }

  function appendBadges(block, badges) {
    var row = document.createElement('div');
    row.className = 'result-meta';
    badges.forEach(function (b) { row.appendChild(b); });
    block.appendChild(row);
  }

  function appendNote(block, text, badgeClass) {
    var row = document.createElement('div');
    row.className = 'result-meta';
    row.appendChild(badge(text, badgeClass));
    block.appendChild(row);
  }

  function appendLabel(block, text) {
    var label = document.createElement('div');
    label.className = 'hint';
    label.textContent = text;
    block.appendChild(label);
  }

  function appendArrayOutput(block, arr) {
    var pre = document.createElement('code');
    pre.className = 'array-output';
    pre.textContent = formatArrayText(arr);
    block.appendChild(pre);
  }

  function appendStatGrid(block, stats) {
    var grid = document.createElement('div');
    grid.className = 'stat-grid';
    stats.forEach(function (stat) {
      var tile = document.createElement('div');
      tile.className = 'stat-tile';
      var label = document.createElement('span');
      label.className = 'stat-label';
      label.textContent = stat.label;
      var value = document.createElement('span');
      value.className = 'stat-value';
      value.textContent = String(stat.value);
      tile.appendChild(label);
      tile.appendChild(value);
      grid.appendChild(tile);
    });
    block.appendChild(grid);
  }

  function renderBlock(block, copyText) {
    resultContent.innerHTML = '';
    resultContent.appendChild(block);
    lastResultText = copyText;
    copyBtn.hidden = false;
  }

  function renderError(message) {
    var block = document.createElement('div');
    block.className = 'result-block is-error';
    var h4 = document.createElement('h4');
    h4.textContent = 'Cannot continue';
    var p = document.createElement('p');
    p.style.margin = '0';
    p.textContent = message;
    block.appendChild(h4);
    block.appendChild(p);

    resultContent.innerHTML = '';
    resultContent.appendChild(block);
    lastResultText = '';
    copyBtn.hidden = true;
  }

  function formatArrayText(arr) {
    if (arr.length === 0) return '(empty)';
    if (arr.length <= DISPLAY_LIMIT) return '[ ' + arr.join(', ') + ' ]';
    var shown = arr.slice(0, DISPLAY_LIMIT).join(', ');
    return '[ ' + shown + ', … ] (+' + (arr.length - DISPLAY_LIMIT) + ' more, ' + arr.length + ' total)';
  }

  function formatNumber(n) {
    if (Number.isInteger(n)) return String(n);
    return n.toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
  }

  function formatTime(ms) {
    if (ms < 1) return (ms * 1000).toFixed(0) + ' µs';
    if (ms < 1000) return ms.toFixed(2) + ' ms';
    return (ms / 1000).toFixed(2) + ' s';
  }

  function copyResult() {
    if (!lastResultText) return;
    navigator.clipboard.writeText(lastResultText).then(function () {
      var original = copyBtn.textContent;
      copyBtn.textContent = 'Copied!';
      window.setTimeout(function () { copyBtn.textContent = original; }, 1200);
    }).catch(function () {
      // Clipboard API unavailable (e.g. insecure context) — fail silently.
    });
  }
})();

