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
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.toString().trim() === "") {
      setSelectedText(null);
      return;
    }

    const range = selection.getRangeAt(0);
    const textNode = textRef.current?.firstChild;

    if (textNode && range.startContainer === textNode && range.endContainer === textNode) {
      setSelectedText({
        start: range.startOffset,
        end: range.endOffset,
      });
    }
  };

  // Add annotation for selected text
  const addAnnotation = () => {
    if (selectedText && selectedLabel) {
      const newAnnotation: Annotation = {
        label: selectedLabel,
        start: selectedText.start,
        end: selectedText.end,
      };

      // Check for overlapping annotations
      const isOverlapping = annotations.some(
        (ann) =>
          (newAnnotation.start >= ann.start && newAnnotation.start < ann.end) ||
          (newAnnotation.end > ann.start && newAnnotation.end <= ann.end) ||
          (newAnnotation.start <= ann.start && newAnnotation.end >= ann.end)
      );

      if (!isOverlapping) {
        setAnnotations([...annotations, newAnnotation].sort((a, b) => a.start - b.start));
        setSelectedText(null);
        window.getSelection()?.removeAllRanges();
      } else {
        alert("Annotations cannot overlap. Please remove overlapping annotations first.");
      }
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

    let lastEnd = 0;
    const elements: JSX.Element[] = [];

    annotations.forEach((annotation, index) => {
      // Add text before annotation
      if (annotation.start > lastEnd) {
        elements.push(
          <span key={`text-${lastEnd}`}>
            {text.substring(lastEnd, annotation.start)}
          </span>
        );
      }

      // Add annotated text
      elements.push(
        <mark
          key={`annotation-${index}`}
          style={{
            backgroundColor: getColorForLabel(annotation.label),
            padding: "0 2px",
            borderRadius: "2px",
            position: "relative",
          }}
        >
          {text.substring(annotation.start, annotation.end)}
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
          <button
            onClick={() => removeAnnotation(index)}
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
        </mark>
      );

      lastEnd = annotation.end;
    });

    // Add remaining text
    if (lastEnd < text.length) {
      elements.push(
        <span key={`text-${lastEnd}`}>{text.substring(lastEnd)}</span>
      );
    }

    return elements;
  };

  // Generate a color for a label
  const getColorForLabel = (label: string): string => {
    // Simple hash function to generate a color
    let hash = 0;
    for (let i = 0; i < label.length; i++) {
      hash = label.charCodeAt(i) + ((hash << 5) - hash);
    }

    // Convert to RGB with good contrast and light enough to show text
    const r = ((hash & 0xFF0000) >> 16) % 200 + 55;
    const g = ((hash & 0x00FF00) >> 8) % 200 + 55;
    const b = (hash & 0x0000FF) % 200 + 55;

    return `rgba(${r}, ${g}, ${b}, 0.3)`;
  };

  return (
    <div style={{ fontFamily: "sans-serif", padding: "10px" }}>
      <div style={{ marginBottom: "10px" }}>
        <select
          value={selectedLabel}
          onChange={(e) => setSelectedLabel(e.target.value)}
          style={{
            padding: "5px",
            marginRight: "10px",
            borderRadius: "4px",
            border: "1px solid #ccc",
          }}
        >
          {labels.map((label) => (
            <option key={label} value={label}>
              {label}
            </option>
          ))}
        </select>
        <button
          onClick={addAnnotation}
          disabled={!selectedText || !selectedLabel}
          style={{
            padding: "5px 10px",
            backgroundColor: selectedText && selectedLabel ? "#4CAF50" : "#ccc",
            color: "white",
            border: "none",
            borderRadius: "4px",
            cursor: selectedText && selectedLabel ? "pointer" : "not-allowed",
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
        </div>
      )}
    </div>
  );
};

export default withStreamlitConnection(TextAnnotator);
