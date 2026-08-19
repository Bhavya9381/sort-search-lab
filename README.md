# Algo Compare

Algo Compare is a browser-based playground for learning how common sorting, searching, and dataset-analysis algorithms behave. Enter a list of numbers, choose an operation, and inspect the result, complexity information, and execution time.

Everything runs locally in the browser. No server, build step, package manager, or data upload is required.

## What It Includes

- Sort numbers with Merge Sort, Quick Sort, or Bubble Sort.
- Compare all three sorting algorithms in one result table.
- Watch supported sorting operations as an animated bar chart.
- See the value represented by each bar for small datasets.
- Search with Linear Search or Binary Search.
- Find minimum and maximum values.
- Review dataset statistics such as count, unique values, sum, average, and range.
- Use ready-made Random, Sorted, Reversed, and Duplicates datasets.
- Copy the latest result to the clipboard.
- Get clear validation for empty, invalid, or oversized input.

## How It Works

1. The app reads comma-separated numbers from the dataset field.
2. Input is validated and converted into numeric values.
3. The selected algorithm runs on a copy of the input, so the original dataset is preserved for comparison.
4. Results are rendered into the page with complexity badges, timing, and formatted output.
5. For sorting datasets of 120 values or fewer, the optional visualizer records algorithm steps and plays them back as bars.

```mermaid
flowchart LR
	A[Enter numbers] --> B[Validate input]
	B --> C{Choose an action}
	C --> D[Sort]
	C --> E[Search]
	C --> F[Analyze]
	D --> G[Result and optional animation]
	E --> H[Match or not found result]
	F --> I[Statistics and min/max]
```

## Quick Start

### Requirements

- A modern browser such as Chrome, Edge, Firefox, or Safari.
- No external dependencies.

### Run locally

1. Download or clone this repository.
2. Open the project folder in VS Code or another editor.
3. Open `index.html` directly in a browser.

For a local server workflow, run any static file server from the project directory. For example, with Python installed:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Usage

1. Enter values separated by commas, for example `42, 7, 19, 3, 56`.
2. Use a Quick fill button if you want sample data.
3. Choose whether sorting should be animated.
4. Select Turbo, Normal, or Chill playback speed when animation is enabled.
5. Choose a sorting, searching, or analysis action.
6. Read the result card. Use Copy when you need the formatted result elsewhere.

### Searching notes

- Linear Search works directly on the entered order.
- Binary Search sorts a copy before searching, so the original input remains unchanged.
- The search target must be a valid number.

### Animation notes

- Animation is available for datasets with more than one and no more than 120 values.
- Numeric labels are shown for up to 40 bars so labels remain readable.
- Large Bubble Sort datasets display a warning because the algorithm is quadratic.

## Algorithms Explained

### Merge Sort

Merge Sort repeatedly divides the array into smaller halves, sorts each half, and merges the sorted halves. It gives predictable performance and keeps equal values in their original relative order when implemented stably.

| Case | Complexity |
| --- | --- |
| Time | $O(n log n)$ |
| Extra space | $O(n)$ |

### Quick Sort

Quick Sort chooses a pivot, partitions values around that pivot, and recursively processes the two sides. This implementation uses an in-place partitioning strategy and an iterative stack to avoid deep recursive calls.

| Case | Complexity |
| --- | --- |
| Average time | $O(n log n)$ |
| Worst-case time | $O(n^2)$ |
| Extra space | $O(log n)$ average |

### Bubble Sort

Bubble Sort compares neighboring values and swaps them when they are out of order. It is easy to understand and useful for demonstrations, but is usually unsuitable for large datasets. This version stops early when a full pass makes no swaps.

| Case | Complexity |
| --- | --- |
| Average/worst time | $O(n^2)$ |
| Best time | $O(n)$ |
| Extra space | $O(1)$ |

### Search and Analysis Operations

| Operation | Purpose | Complexity |
| --- | --- | --- |
| Linear Search | Checks values from left to right | $O(n)$ time, $O(1)$ space |
| Binary Search | Searches a sorted copy by repeatedly halving the range | $O(log n)$ search time, $O(1)$ space |
| Min / Max | Finds both extremes in one scan | $O(n)$ time, $O(1)$ space |
| Analyze Dataset | Calculates summary statistics | $O(n)$ time, $O(n)$ space for unique-value tracking |

## Project Structure

```text
algo-cmp/
|-- index.html   # Application structure and accessible controls
|-- style.css    # Neon visual design, responsive layout, and animations
|-- code.js      # Validation, algorithms, visualizer, and DOM rendering
|-- README.md    # Project documentation
```

## Technologies

- HTML5 for semantic page structure and controls.
- CSS3 for responsive layout, custom properties, visual effects, and motion.
- Vanilla JavaScript for all application logic and rendering.
- Browser APIs including `performance.now()`, Clipboard API, and DOM events.

## Configuration and Limits

The application has no environment variables or build configuration. Important limits are defined near the top of `code.js`:

- Maximum input: 5,000 values.
- Bubble Sort warning: more than 1,500 values.
- Animated sorting: up to 120 values.
- Bar value labels: up to 40 values.

These limits keep the page responsive while still allowing larger datasets for non-animated operations.

## Privacy

The application is client-side only. Your data is processed in the current browser tab and is never sent to a backend service.

## License

No license has been specified for this project yet. Add a license file before distributing or reusing the code publicly.
