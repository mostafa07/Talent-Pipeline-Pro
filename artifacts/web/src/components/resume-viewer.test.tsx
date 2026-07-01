import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import type { Resume } from "@workspace/api-client-react";
import { ResumeViewer } from "./resume-viewer";

function makeResume(overrides: Partial<Resume> = {}): Resume {
  return {
    id: 1,
    candidateId: 1,
    fileName: "resume.txt",
    fileUrl: "https://example.com/resumes/resume.txt",
    content: "INLINE_RESUME_BODY: senior engineer, TypeScript, React.",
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

describe("ResumeViewer", () => {
  it("renders resume text inline and exposes a working download affordance", () => {
    const resume = makeResume();
    render(<ResumeViewer resume={resume} open onOpenChange={() => {}} />);

    expect(
      screen.getByText(/INLINE_RESUME_BODY: senior engineer/i),
    ).toBeInTheDocument();
    expect(screen.getAllByText("resume.txt").length).toBeGreaterThan(0);

    const download = screen.getByRole("link", { name: /download/i });
    expect(download).toHaveAttribute("href", resume.fileUrl);
    expect(download).toHaveAttribute("download", "resume.txt");

    expect(document.querySelector("iframe")).toBeNull();
  });

  it("renders a PDF inline via an iframe and offers download", () => {
    const resume = makeResume({
      fileName: "resume.pdf",
      fileUrl: "https://example.com/resumes/resume.pdf",
      content: null,
    });
    render(<ResumeViewer resume={resume} open onOpenChange={() => {}} />);

    const iframe = document.querySelector("iframe");
    expect(iframe).not.toBeNull();
    expect(iframe).toHaveAttribute("src", resume.fileUrl);
    expect(iframe).toHaveAttribute("title", "resume.pdf");

    expect(
      screen.getByRole("link", { name: /download/i }),
    ).toBeInTheDocument();
  });

  it("shows extracted text but no download affordance when there is no file", () => {
    const resume = makeResume({
      fileName: "pasted-resume.txt",
      fileUrl: null,
      content: "TEXT_ONLY_RESUME body content",
    });
    render(<ResumeViewer resume={resume} open onOpenChange={() => {}} />);

    expect(
      screen.getByText(/TEXT_ONLY_RESUME body content/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /download/i })).toBeNull();
  });

  it("shows a can't-preview fallback when there is neither a file nor extracted text", () => {
    const resume = makeResume({
      fileName: "empty.docx",
      fileUrl: null,
      content: null,
    });
    render(<ResumeViewer resume={resume} open onOpenChange={() => {}} />);

    expect(
      screen.getByText(/can't be previewed here/i),
    ).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /download/i })).toBeNull();
  });

  it("renders nothing meaningful when there is no resume", () => {
    render(<ResumeViewer resume={null} open onOpenChange={() => {}} />);
    expect(screen.queryByRole("link", { name: /download/i })).toBeNull();
  });
});
