import streamlit as st
import pandas as pd
import json
from text_annotator import text_annotator

# Set page config
st.set_page_config(page_title="Text Annotation Tool", layout="wide")

# Initialize session state
if "current_index" not in st.session_state:
    st.session_state.current_index = 0
if "data" not in st.session_state:
    st.session_state.data = None
if "labels" not in st.session_state:
    st.session_state.labels = ["HOSPITALITY", "HARDWARE", "OTHER"]
if "new_label" not in st.session_state:
    st.session_state.new_label = ""

# Title and description
st.title("Text Annotation Tool")
st.markdown("""
This tool allows you to annotate text by highlighting parts of it and assigning labels.
1. Upload a CSV file with a 'text' column
2. Define labels that you want to use for annotation
3. Highlight text with your mouse and assign a label
4. Navigate between texts using the 'Back' and 'Next' buttons
""")

# Sidebar for file upload and label management
with st.sidebar:
    st.header("Upload Data")
    uploaded_file = st.file_uploader("Choose a CSV file", type="csv")
    
    if uploaded_file is not None and st.session_state.data is None:
        try:
            df = pd.read_csv(uploaded_file)
            if 'text' not in df.columns:
                st.error("The CSV file must contain a 'text' column.")
            else:
                # Add annotations column if it doesn't exist
                if 'annotations' not in df.columns:
                    df['annotations'] = [json.dumps([]) for _ in range(len(df))]
                st.session_state.data = df
                st.success(f"Loaded {len(df)} texts successfully!")
        except Exception as e:
            st.error(f"Error loading file: {e}")
    
    st.header("Manage Labels")
    
    # Display existing labels
    st.subheader("Current Labels")
    for i, label in enumerate(st.session_state.labels):
        col1, col2 = st.columns([3, 1])
        with col1:
            st.text(label)
        with col2:
            if st.button("Delete", key=f"delete_{i}"):
                st.session_state.labels.pop(i)
                st.rerun()
    
    # Add new label
    st.subheader("Add New Label")
    new_label = st.text_input("Label name", key="new_label_input")
    if st.button("Add Label"):
        if new_label and new_label not in st.session_state.labels:
            st.session_state.labels.append(new_label)
            st.session_state.new_label = ""
            # st.rerun()
            st.rerun()
        elif new_label in st.session_state.labels:
            st.warning("This label already exists.")
        else:
            st.warning("Please enter a label name.")

# Main content area
if st.session_state.data is not None:
    df = st.session_state.data
    
    # Navigation controls
    col1, col2, col3 = st.columns([1, 3, 1])
    with col1:
        if st.button("← Back", disabled=st.session_state.current_index <= 0):
            st.session_state.current_index -= 1
            st.rerun()
    
    with col2:
        st.write(f"Text {st.session_state.current_index + 1} of {len(df)}")
    
    with col3:
        if st.button("Next →", disabled=st.session_state.current_index >= len(df) - 1):
            # Save current annotations before moving to next
            if st.session_state.current_index < len(df):
                df.at[st.session_state.current_index, 'annotations'] = json.dumps(st.session_state.get('current_annotations', []))
                st.session_state.data = df
            st.session_state.current_index += 1
            st.rerun()
    
    # Display current text with annotation component
    current_text = df.iloc[st.session_state.current_index]['text']
    
    # Parse existing annotations if any
    try:
        current_annotations = json.loads(df.iloc[st.session_state.current_index]['annotations'])
    except (json.JSONDecodeError, TypeError):
        current_annotations = []
    
    st.subheader("Annotate Text")
    if not st.session_state.labels:
        st.warning("Please add at least one label in the sidebar before annotating.")
    else:
        # Use the custom component for text annotation
        annotations = text_annotator(
            text=current_text,
            annotations=current_annotations,
            labels=st.session_state.labels,
            key=f"annotator_{st.session_state.current_index}"
        )
        
        # Store the current annotations in session state
        st.session_state.current_annotations = annotations
        
        # Update the dataframe with the latest annotations
        df.at[st.session_state.current_index, 'annotations'] = json.dumps(annotations)
        st.session_state.data = df
    
    # Display current annotations
    st.subheader("Current Annotations")
    if annotations:
        for i, ann in enumerate(annotations):
            st.write(f"**{ann['label']}**: '{current_text[ann['start']:ann['end']]}'")
    else:
        st.write("No annotations yet.")
    
    # Export button
    if st.button("Export Annotated Data"):
        csv = df.to_csv(index=False).encode('utf-8')
        st.download_button(
            label="Download CSV",
            data=csv,
            file_name="annotated_data.csv",
            mime="text/csv",
        )
else:
    st.info("Please upload a CSV file with a 'text' column to start annotating.")