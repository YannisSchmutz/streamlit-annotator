# Text Annotation Tool

A Streamlit application for annotating text with custom labels. This tool allows users to upload CSV files containing text data, define custom labels, and annotate text by highlighting portions and assigning labels.

## Features

- Upload CSV files with a 'text' column
- Define and manage custom annotation labels
- Highlight text with mouse and assign labels
- Navigate between texts with back/next buttons
- View current annotations for each text
- Export annotated data as CSV

## Installation

### Prerequisites

- Python 3.7+
- Node.js and npm

### Setup

1. Clone this repository: (TODO)
```bash
git clone https://github.com/yourusername/streamlit-text-annotator.git
cd streamlit-text-annotator
```

2. Create a virtual environment and install Python dependencies:
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install streamlit pandas
```

3. Install and build the frontend component:
```bash
npm install
npm run build
cd ../..
```

## Development Mode

To run the application in development mode with hot-reloading for the custom component:

1. Make sure `_RELEASE = False` is set in `text_annotator/__init__.py`:
```python
# Create a _RELEASE constant. We'll set this to False while we're developing
# the component, and True when we're ready to package and distribute it.
_RELEASE = False
```

2. Start the frontend development server:
```bash
cd text_annotator/frontend
npm start  # Starts the server on port 3000 (default)
```

3. In a separate terminal, run the Streamlit app:
```bash
streamlit run app.py
```

**Note**: If you're having trouble loading the component, make sure the React development server is running on port 3000 before starting the Streamlit app.

### Port Configuration

By default, the React development server runs on port 3000, and the Streamlit component is configured to connect to this port. If you need to use a different port, you have two options:

#### Option 1: Use port 3001 with the provided script

```bash
cd text_annotator/frontend
npm run start-3001  # Starts the server on port 3001
```

Then modify `text_annotator/__init__.py` to use port 3001:
```python
# Change this line:
url="http://localhost:3000",
# To:
url="http://localhost:3001",
```

#### Option 2: Use a custom port

If you need to use a different port:

1. Start the React server with a custom port:
```bash
cd text_annotator/frontend
PORT=8000 npm start  # Replace 8000 with your desired port
```

2. Modify `text_annotator/__init__.py` to match your port:
```python
# Change this line:
url="http://localhost:3000",
# To:
url="http://localhost:8000",  # Replace 8000 with your port
```

## Technical Notes

This project uses a custom implementation of the Streamlit component communication protocol instead of relying on the `streamlit-component-lib` package. This approach was chosen to avoid dependency issues with the `apache-arrow` package, which is a transitive dependency of `streamlit-component-lib`.

The custom implementation:
- Uses `window.parent.postMessage` to send data to Streamlit
- Listens for messages from Streamlit using the `message` event
- Implements the same API as `streamlit-component-lib` but without the dependency on `apache-arrow`

## Troubleshooting

### Component Loading Issues

If you're having trouble loading the component in Streamlit, try the following steps:

1. **Use Development Mode**: Set `_RELEASE = False` in `text_annotator/__init__.py` and run the React development server before starting the Streamlit app.

2. **Check Port Configuration**: Make sure the port in `text_annotator/__init__.py` matches the port your React development server is running on (default is 3000).

3. **Clear Browser Cache**: Sometimes browser caching can cause issues with loading the component. Try clearing your browser cache or using an incognito/private browsing window.

4. **Check Console Logs**: Open your browser's developer tools (F12 or right-click > Inspect) and check the console for any error messages that might help identify the issue.

5. **Rebuild the Component**: If you've made changes to the frontend code, make sure to rebuild the component using `npm run build` in the `text_annotator/frontend` directory.

### Common Errors

- **"The app is attempting to load the component from http://localhost:3001, and hasn't received its Streamlit.setComponentReady() message"**: This error indicates that Streamlit is trying to connect to the component on port 3001, but either the development server isn't running or it's running on a different port. Make sure the React development server is running on the correct port before starting the Streamlit app.

## Usage

1. Start the application:
```bash
streamlit run app.py
```

2. Upload a CSV file with a 'text' column.

3. Add labels in the sidebar that you want to use for annotation.

4. Highlight text with your mouse and click "Add Annotation" to assign the selected label.

5. Navigate between texts using the "Back" and "Next" buttons.

6. When finished, click "Export Annotated Data" to download the annotated dataset as a CSV file.

## CSV Format

The input CSV file should have at least a 'text' column. The output CSV will include an additional 'annotations' column containing JSON-formatted annotation data with the following structure:

```json
[
  {"label": "label1", "start": 0, "end": 10},
  {"label": "label2", "start": 15, "end": 30}
]
```

## Example

1. Use the provided sample data file:
```bash
# Run the app with the sample data
streamlit run app.py
# Then upload the sample_data.csv file
```

Alternatively, create your own CSV file with a 'text' column:
```csv
text
"This is a sample text for annotation."
"Another example text that can be annotated."
```

2. Upload this file to the application.

3. Add labels like "Person", "Organization", "Location", etc.

4. Highlight portions of text and assign labels.

5. Export the annotated data when finished.

## License

MIT
