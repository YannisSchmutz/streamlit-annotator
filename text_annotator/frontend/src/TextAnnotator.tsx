import React, { useState, useEffect, useRef } from "react";
import {
  Streamlit,
  withStreamlitConnection,
  ComponentProps,
} from "streamlit-component-lib";

interface Annotation {
  label: string;
  start: number;
  end: number;
}

interface TextAnnotatorProps extends ComponentProps {
  args: {
    text: string;
    annotations: Annotation[];
    labels: string[];
  };
}

const TextAnnotator: React.FC<TextAnnotatorProps> = (props) => {
  const { text, annotations: initialAnnotations, labels } = props.args;
  const [annotations, setAnnotations] = useState<Annotation[]>(initialAnnotations);
  const [selectedLabel, setSelectedLabel] = useState<string>(labels.length > 0 ? labels[0] : "");
  const [selectedText, setSelectedText] = useState<{ start: number; end: number } | null>(null);
  const textRef = useRef<HTMLDivElement>(null);

  // Send annotations back to Streamlit whenever they change
  useEffect(() => {
    // Use Streamlit.setComponentValue to communicate with Streamlit
    Streamlit.setComponentValue(annotations);
  }, [annotations]);

  // Tell Streamlit the height of this component
  useEffect(() => {
    Streamlit.setFrameHeight();
  }, [annotations, selectedText]);

  // Handle text selection
  const handleMouseUp = () => {
    console.log("handleMouseUp");

    const selection = window.getSelection();
    console.log("selection: ", selection);
    if (!selection || selection.rangeCount === 0 || selection.toString().trim() === "") {
      console.log("No selection, setting selectedText to null")
      setSelectedText(null);
      return;
    }

    const range = selection.getRangeAt(0);
    console.log("range: ", range);

    // If there are no annotations yet, use the simple approach
    if (annotations.length === 0) {
      const textNode = textRef.current?.firstChild;
      console.log("textNode (no annotations): ", textNode);

      if (textNode && range.startContainer === textNode && range.endContainer === textNode) {
        console.log("Going to set selected text (simple case)")
        setSelectedText({
          start: range.startOffset,
          end: range.endOffset,
        });
      }
      return;
    }

    // If we have annotations, we need to calculate the absolute positions
    // Get all text nodes within the textRef
    const textContainer = textRef.current;
    if (!textContainer) return;

    // Function to get all text nodes within a container
    const getTextNodes = (node: Node): Node[] => {
      const textNodes: Node[] = [];
      const walker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT, null);

      let currentNode: Node | null;
      while (currentNode = walker.nextNode()) {
        textNodes.push(currentNode);
      }

      return textNodes;
    };

    // Get all text nodes
    const textNodes = getTextNodes(textContainer);
    console.log("textNodes: ", textNodes);

    // Create a mapping of nodes to their positions in the original text
    const nodePositions: { node: Node; start: number; end: number }[] = [];

    // We need to find the position of each text node in the original text
    textNodes.forEach(node => {
      const nodeText = node.textContent || "";
      if (nodeText.length === 0) return;

      // Find where this text appears in the original text
      // We need to handle the case where the same text appears multiple times
      let searchStartIndex = 0;
      let found = false;

      while (!found && searchStartIndex < text.length) {
        const index = text.indexOf(nodeText, searchStartIndex);
        if (index === -1) break;

        // Check if this position is already covered by another node
        const isPositionCovered = nodePositions.some(pos => 
          (index >= pos.start && index < pos.end) || 
          (index + nodeText.length > pos.start && index + nodeText.length <= pos.end)
        );

        if (!isPositionCovered) {
          nodePositions.push({
            node,
            start: index,
            end: index + nodeText.length
          });
          found = true;
        } else {
          searchStartIndex = index + 1;
        }
      }
    });

    console.log("nodePositions: ", nodePositions);

    // Find the nodes that contain the start and end of the selection
    const startNode = nodePositions.find(
      item => item.node === range.startContainer
    );
    const endNode = nodePositions.find(
      item => item.node === range.endContainer
    );

    console.log("startNode: ", startNode);
    console.log("endNode: ", endNode);

    if (startNode && endNode) {
      // Calculate the absolute positions
      const absoluteStart = startNode.start + range.startOffset;
      const absoluteEnd = endNode.start + range.endOffset;

      console.log("Going to set selected text (complex case)");
      console.log("absoluteStart: ", absoluteStart, "absoluteEnd: ", absoluteEnd);
      console.log("Selected text: ", text.substring(absoluteStart, absoluteEnd));
      console.log("Original selection text: ", selection.toString());

      setSelectedText({
        start: absoluteStart,
        end: absoluteEnd,
      });
    }
  };

  // Add annotation for selected text
  const addAnnotation = () => {

    console.log("Selected text: ", selectedText);
    console.log("start: ", selectedText?.start, 'end', selectedText?.end);
    console.log("Selected label: ", selectedLabel);

    if (selectedText && selectedLabel) {
      const newAnnotation: Annotation = {
        label: selectedLabel,
        start: selectedText.start,
        end: selectedText.end,
      };

      // Add the new annotation and sort by start position
      setAnnotations([...annotations, newAnnotation].sort((a, b) => a.start - b.start));

      // Clear the selection to allow for a new selection
      window.getSelection()?.removeAllRanges();
      // Reset selectedText to null to force the user to make a new selection
      setSelectedText(null);
    }
  };

  // Remove annotation
  const removeAnnotation = (index: number) => {
    const newAnnotations = [...annotations];
    newAnnotations.splice(index, 1);
    setAnnotations(newAnnotations);
  };

  // Render annotated text
  const renderAnnotatedText = () => {
    if (!text) return null;

    // Filter annotations to only show those with the currently selected label
    const filteredAnnotations = annotations.filter(
      (annotation) => annotation.label === selectedLabel
    );

    // Create an array of all the points where annotations start or end
    type Point = { position: number; isStart: boolean; annotationIndex: number };
    const points: Point[] = [];

    filteredAnnotations.forEach((annotation, index) => {
      points.push({ position: annotation.start, isStart: true, annotationIndex: index });
      points.push({ position: annotation.end, isStart: false, annotationIndex: index });
    });

    // Sort points by position
    points.sort((a, b) => {
      if (a.position !== b.position) return a.position - b.position;
      // If positions are equal, end points come before start points
      return a.isStart ? 1 : -1;
    });

    const elements: JSX.Element[] = [];
    let lastPosition = 0;
    const activeAnnotations = new Set<number>();

    // Process each point
    points.forEach((point) => {
      // Add text segment before this point if needed
      if (point.position > lastPosition) {
        const segment = text.substring(lastPosition, point.position);

        if (activeAnnotations.size === 0) {
          // No active annotations, render as plain text
          elements.push(
            <span key={`text-${lastPosition}`}>
              {segment}
            </span>
          );
        } else {
          // Text is part of one or more annotations
          // For simplicity, we'll use the first active annotation's style
          const firstActiveIndex = Array.from(activeAnnotations)[0];
          const annotation = filteredAnnotations[firstActiveIndex];

          elements.push(
            <mark
              key={`text-${lastPosition}-${firstActiveIndex}`}
              style={{
                backgroundColor: getColorForLabel(annotation.label),
                padding: "0 2px",
                borderRadius: "2px",
                position: "relative",
              }}
            >
              {segment}
              {/* Only show label if this is the start of the annotation */}
              {lastPosition === annotation.start && (
                <span
                  style={{
                    position: "absolute",
                    top: "-18px",
                    left: 0,
                    fontSize: "10px",
                    backgroundColor: getColorForLabel(annotation.label),
                    padding: "0 4px",
                    borderRadius: "2px",
                  }}
                >
                  {annotation.label}
                </span>
              )}
              {/* Only show remove button if this is the start of the annotation */}
              {lastPosition === annotation.start && (
                <button
                  onClick={() => removeAnnotation(firstActiveIndex)}
                  style={{
                    position: "absolute",
                    top: "-18px",
                    right: 0,
                    fontSize: "10px",
                    backgroundColor: "#ff4d4d",
                    color: "white",
                    border: "none",
                    borderRadius: "2px",
                    cursor: "pointer",
                    padding: "0 4px",
                  }}
                >
                  ×
                </button>
              )}
            </mark>
          );
        }
      }

      // Update active annotations
      if (point.isStart) {
        activeAnnotations.add(point.annotationIndex);
      } else {
        activeAnnotations.delete(point.annotationIndex);
      }

      lastPosition = point.position;
    });

    // Add remaining text
    if (lastPosition < text.length) {
      elements.push(
        <span key={`text-${lastPosition}`}>{text.substring(lastPosition)}</span>
      );
    }

    return elements;
  };

  // Generate a color for a label
  const getColorForLabel = (label: string): string => {
    // For a small set of labels (around 3), use predefined distinct colors
    const predefinedColors = [
      "rgba(255, 102, 102, 0.3)",  // Light red
      "rgba(102, 178, 255, 0.3)",  // Light blue
      "rgba(102, 255, 102, 0.3)",  // Light green
      "rgba(255, 178, 102, 0.3)",  // Light orange
      "rgba(178, 102, 255, 0.3)",  // Light purple
    ];

    // Create a stable index for the label
    let index = 0;
    for (let i = 0; i < label.length; i++) {
      index = (index * 31 + label.charCodeAt(i)) % predefinedColors.length;
    }

    return predefinedColors[index];
  };

  return (
    <div style={{ fontFamily: "sans-serif", padding: "10px" }}>
      <div style={{ marginBottom: "10px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", marginBottom: "10px" }}>
          {labels.map((label) => (
            <label key={label} style={{ display: "flex", alignItems: "center", cursor: "pointer" }}>
              <input
                type="radio"
                name="label-selection"
                value={label}
                checked={selectedLabel === label}
                onChange={() => setSelectedLabel(label)}
                style={{ marginRight: "5px" }}
              />
              <span style={{ 
                padding: "3px 8px", 
                borderRadius: "4px", 
                backgroundColor: getColorForLabel(label),
                border: selectedLabel === label ? "1px solid #666" : "1px solid transparent"
              }}>
                {label}
              </span>
            </label>
          ))}
        </div>
        <button
          onClick={addAnnotation}
          // disabled={!selectedText || !selectedLabel}
          style={{
            padding: "5px 10px",
            // backgroundColor: selectedText && selectedLabel ? "#4CAF50" : "#ccc",
            backgroundColor: "#4CAF50",
            color: "white",
            border: "none",
            borderRadius: "4px",
            // cursor: selectedText && selectedLabel ? "pointer" : "not-allowed",
            cursor: "pointer",
          }}
        >
          Add Annotation
        </button>
      </div>

      <div
        ref={textRef}
        onMouseUp={handleMouseUp}
        style={{
          lineHeight: "1.6",
          padding: "10px",
          border: "1px solid #ddd",
          borderRadius: "4px",
          backgroundColor: "#f9f9f9",
          position: "relative",
          minHeight: "100px",
        }}
      >
        {annotations.length > 0 ? renderAnnotatedText() : text}
      </div>

      {selectedText && (
        <div style={{ marginTop: "10px", fontSize: "12px", color: "#666" }}>
          Selected text: "{text.substring(selectedText.start, selectedText.end)}"
          Start: {selectedText.start}, End: {selectedText.end}
        </div>
      )}
    </div>
  );
};

export default withStreamlitConnection(TextAnnotator);
