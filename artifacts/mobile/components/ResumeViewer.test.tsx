import React from "react";
import { render, screen } from "@testing-library/react-native";
import type { Resume } from "@workspace/api-client-react";

import { ResumeViewer } from "./ResumeViewer";

jest.mock("@/lib/auth", () => ({
  getApiBaseUrl: () => "https://api.example.com",
}));

jest.mock("@/components/PdfView", () => {
  const RN = require("react-native");
  const ReactLocal = require("react");
  return {
    PdfView: () =>
      ReactLocal.createElement(RN.View, { testID: "pdf-view" }),
  };
});

function makeResume(overrides: Partial<Resume> = {}): Resume {
  return {
    id: 1,
    candidateId: 1,
    fileName: "resume.txt",
    fileUrl: "https://example.com/resumes/resume.txt",
    content: "INLINE_RESUME_BODY: senior engineer, TypeScript, React Native.",
    version: 1,
    parsedSkills: null,
    parsedYearsExperience: null,
    parsedTitles: null,
    parsedEducation: null,
    parsedAt: null,
    createdAt: "2026-01-15T00:00:00.000Z",
    ...overrides,
  };
}

describe("ResumeViewer (mobile)", () => {
  it("renders resume text inline and shows the download affordance", () => {
    render(
      <ResumeViewer resume={makeResume()} visible onClose={() => {}} />,
    );

    expect(
      screen.getByText(/INLINE_RESUME_BODY: senior engineer/i),
    ).toBeTruthy();
    expect(screen.getByTestId("resume-viewer-download")).toBeTruthy();
    expect(screen.queryByTestId("pdf-view")).toBeNull();
  });

  it("renders a PDF inline via the PdfView and shows download", () => {
    render(
      <ResumeViewer
        resume={makeResume({
          fileName: "resume.pdf",
          fileUrl: "https://example.com/resumes/resume.pdf",
          content: null,
        })}
        visible
        onClose={() => {}}
      />,
    );

    expect(screen.getByTestId("pdf-view")).toBeTruthy();
    expect(screen.getByTestId("resume-viewer-download")).toBeTruthy();
  });

  it("shows extracted text but no download when there is no file", () => {
    render(
      <ResumeViewer
        resume={makeResume({
          fileName: "pasted-resume.txt",
          fileUrl: null,
          content: "TEXT_ONLY_RESUME body content",
        })}
        visible
        onClose={() => {}}
      />,
    );

    expect(screen.getByText(/TEXT_ONLY_RESUME body content/i)).toBeTruthy();
    expect(screen.queryByTestId("resume-viewer-download")).toBeNull();
  });

  it("shows a can't-preview fallback with neither file nor text", () => {
    render(
      <ResumeViewer
        resume={makeResume({
          fileName: "empty.docx",
          fileUrl: null,
          content: null,
        })}
        visible
        onClose={() => {}}
      />,
    );

    expect(screen.getByText(/can't be previewed here/i)).toBeTruthy();
    expect(screen.queryByTestId("resume-viewer-download")).toBeNull();
  });
});
