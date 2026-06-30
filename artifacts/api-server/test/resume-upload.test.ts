import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import { db, resumesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import app from "../src/app";
import {
  createTestUser,
  deleteTestUser,
  deleteCompany,
  createCompanyDirect,
  addMemberDirect,
  createCandidateDirect,
  type TestUser,
} from "./helpers";

/**
 * Builds a minimal valid single-page PDF whose page content draws `text`.
 * The xref offsets are computed so pdf-parse (pdf.js) can read it directly.
 */
function buildPdf(text: string): Buffer {
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
  ];
  const stream = `BT /F1 24 Tf 72 700 Td (${text}) Tj ET`;
  objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [];
  objects.forEach((obj, i) => {
    offsets.push(pdf.length);
    pdf += `${i + 1} 0 obj\n${obj}\nendobj\n`;
  });

  const xrefStart = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += `0000000000 65535 f \n`;
  for (const off of offsets) {
    pdf += `${String(off).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  return Buffer.from(pdf, "latin1");
}

/**
 * Builds a minimal valid .docx (OOXML zip) whose document body contains `text`.
 * mammoth reads word/document.xml to extract the raw text.
 */
async function buildDocx(text: string): Promise<Buffer> {
  const JSZip = (await import("jszip")).default;
  const zip = new JSZip();

  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  );

  zip.folder("_rels")!.file(
    ".rels",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );

  zip.folder("word")!.file(
    "document.xml",
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body><w:p><w:r><w:t>${text}</w:t></w:r></w:p></w:body>
</w:document>`,
  );

  return zip.generateAsync({ type: "nodebuffer" });
}

/**
 * Drives the real upload flow: request a presigned URL, PUT the bytes to it,
 * then create the resume record from the returned object path so the server
 * extracts text from object storage exactly as production does.
 */
async function uploadResume(
  user: TestUser,
  candidateId: number,
  fileName: string,
  contentType: string,
  buffer: Buffer,
) {
  const urlRes = await request(app)
    .post("/api/storage/uploads/request-url")
    .set(...user.authHeader)
    .send({ name: fileName, size: buffer.length, contentType });
  expect(urlRes.status).toBe(200);
  const { uploadURL, objectPath } = urlRes.body as {
    uploadURL: string;
    objectPath: string;
  };
  expect(uploadURL).toBeTruthy();
  expect(objectPath).toMatch(/^\/objects\//);

  const put = await fetch(uploadURL, {
    method: "PUT",
    headers: { "Content-Type": contentType },
    body: new Uint8Array(buffer),
  });
  expect(put.ok).toBe(true);

  return request(app)
    .post(`/api/candidates/${candidateId}/resumes`)
    .set(...user.authHeader)
    .send({ fileName, fileUrl: objectPath, contentType });
}

describe("resume upload and parsing end-to-end", () => {
  let user: TestUser;
  let companyId: number;
  let candidateId: number;

  beforeAll(async () => {
    user = await createTestUser();
    const company = await createCompanyDirect("Resume Upload Co");
    companyId = company.id;
    await addMemberDirect(companyId, user.id, "admin");
    const candidate = await createCandidateDirect(companyId, "Ada", "Lovelace");
    candidateId = candidate.id;
  });

  afterAll(async () => {
    await deleteCompany(companyId);
    await deleteTestUser(user.id);
  });

  it("extracts text from an uploaded PDF and stores it as version 1", async () => {
    const res = await uploadResume(
      user,
      candidateId,
      "ada-resume.pdf",
      "application/pdf",
      buildPdf("Senior Software Engineer with ten years of experience"),
    );

    expect(res.status).toBe(201);
    expect(res.body.version).toBe(1);
    expect(res.body.content).toBeTruthy();
    expect(res.body.content).toContain("Senior Software Engineer");
  });

  it("extracts text from an uploaded DOCX and increments the version", async () => {
    const res = await uploadResume(
      user,
      candidateId,
      "ada-resume.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      await buildDocx("Product Manager skilled in roadmapping and discovery"),
    );

    expect(res.status).toBe(201);
    expect(res.body.version).toBe(2);
    expect(res.body.content).toBeTruthy();
    expect(res.body.content).toContain("Product Manager");
  });

  it("returns resumes latest-first with correctly incrementing versions", async () => {
    const list = await request(app)
      .get(`/api/candidates/${candidateId}/resumes`)
      .set(...user.authHeader);

    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(2);
    expect(list.body.map((r: { version: number }) => r.version)).toEqual([2, 1]);
    expect(list.body[0].fileName).toBe("ada-resume.docx");
    expect(list.body[1].fileName).toBe("ada-resume.pdf");

    const stored = await db
      .select()
      .from(resumesTable)
      .where(eq(resumesTable.candidateId, candidateId));
    expect(stored).toHaveLength(2);
    for (const row of stored) {
      expect(row.content && row.content.length).toBeGreaterThan(0);
    }
  });
});
