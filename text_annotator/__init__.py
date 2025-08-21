import os
import streamlit.components.v1 as components

# Create a _RELEASE constant. We'll set this to False while we're developing
# the component, and True when we're ready to package and distribute it.
_RELEASE = False

# Declare a Streamlit component. `declare_component` returns a function
# that is used to create instances of the component. We're naming this
# function "_component_func", with an underscore prefix, because we don't want
# to expose it directly to users. Instead, we will create a custom wrapper
# function, below, that will serve as our component's public API.

# It's important to note that this call to `declare_component` is,
# effectively, the *definition* of our component, with its mixins, JavaScript
# code, and styling. It won't be called until we're actually creating an
# instance of the component in our app.

if not _RELEASE:
    # During development, we can use the hot-reload mechanism of the dev server
    _component_func = components.declare_component(
        "text_annotator",
        url="http://localhost:3001",
    )
else:
    # When we're distributing a production version of the component, we'll
    # replace the `url` param with `path`
    parent_dir = os.path.dirname(os.path.abspath(__file__))
    build_dir = os.path.join(parent_dir, "frontend/build")
    print(f"parent_dir: {parent_dir}")
    print(f"build_dir: {build_dir}")
    _component_func = components.declare_component("text_annotator", path=build_dir)


# Create a wrapper function for the component. This is an optional
# best practice - we could simply expose the component function returned by
# `declare_component` and call it done. The wrapper allows us to customize
# our component's API: we can pre-process its input args, post-process its
# output value, and add a docstring for users.
def text_annotator(text, annotations=None, labels=None, key=None):
    """Create a new instance of the text annotator component.

    Parameters
    ----------
    text: str
        The text to be annotated
    annotations: list
        A list of existing annotations in the format [{"label": "label1", "start": 0, "end": 10}, ...]
    labels: list
        A list of available labels
    key: str or None
        An optional key that uniquely identifies this component. If this is
        None, and the component's arguments are changed, the component will
        be re-mounted in the Streamlit frontend and lose its current state.

    Returns
    -------
    list
        A list of annotations in the format [{"label": "label1", "start": 0, "end": 10}, ...]
    """
    # Call through to our private component function. Arguments we pass here
    # will be sent to the frontend, where they'll be available in an "args"
    # dictionary.
    #
    # "default" is a special argument that specifies the initial return
    # value of the component before the user has interacted with it.
    component_value = _component_func(
        text=text,
        annotations=annotations if annotations is not None else [],
        labels=labels if labels is not None else [],
        key=key,
        default=[],
    )

    # We could modify the value returned from the component if we wanted.
    # There's no need to do this in our simple example - but it's an option.
    return component_value
