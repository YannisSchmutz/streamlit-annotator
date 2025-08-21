import streamlit.components.v1 as components

_component_func = components.declare_component(
        "text_annotator",
        # url="http://localhost:3001/",
        url="http://localhost:3001/",
    )

# _component_func = components.declare_component("text_annotator", path="text_annotator/frontend/build")

_component_func(
    text="This is a test",
    annotations=[{"label": "label1", "start": 0, "end": 5}],
    labels=["label1", "label2"],
    key="annotator_1"
)
