import type { StudyMaterial } from '../types.ts';

export interface MaterialFaqItem {
  question: string;
  answer: string;
}

export function getCanonicalMaterialPath(slug: string): string {
  return `/materials/${encodeURIComponent(slug)}`;
}

export function buildMaterialMetaTitle(material: StudyMaterial): string {
  if (material.seoTitle && material.seoTitle.trim().length > 0) {
    return material.seoTitle.trim();
  }
  const trackLabel = material.examTrack === 'Both' ? 'JEE Main & Adv' : material.examTrack;
  const base = `${material.title} | ${trackLabel} PDF · JEESTUDIO`;
  return base.length <= 68 ? base : `${material.title.slice(0, 52).trim()} | JEESTUDIO PDF`;
}

export function buildMaterialMetaDescription(material: StudyMaterial): string {
  if (material.seoDescription && material.seoDescription.trim().length > 0) {
    return material.seoDescription.trim().slice(0, 160);
  }
  const subj = material.subject === 'All' ? 'Physics, Chemistry & Maths' : material.subject;
  const raw = `${material.summary} (${material.pageCount} pages, ${subj}, ${material.editionOrYear}). Free verified PDF on JEESTUDIO.`;
  return raw.slice(0, 160);
}

export function buildMaterialFaqs(material: StudyMaterial): MaterialFaqItem[] {
  const subjectText = material.subject === 'All' ? 'Physics, Chemistry, and Mathematics' : material.subject;
  const trackText = material.examTrack === 'Both' ? 'JEE Main and JEE Advanced' : material.examTrack;
  const topicPreview = material.topics.slice(0, 3).join(', ');

  return [
    {
      question: `What topics and chapters are covered in ${material.title}?`,
      answer: `${material.title} (${material.pageCount} pages, ${material.fileSizeLabel}) covers ${topicPreview || subjectText} for ${trackText}. ${material.summary}`,
    },
    {
      question: `Is this ${material.materialType} PDF aligned with the latest ${material.editionOrYear} JEE syllabus?`,
      answer: `Yes. Curated by ${material.authorOrSource}, this ${material.materialType.toLowerCase()} pack focuses strictly on tested ${trackText} ${subjectText} concepts with solved derivations and exam-key checks.`,
    },
    {
      question: `How can I download and save ${material.filename} to My Account?`,
      answer: `Register or log in free using the Student Sign-Up panel directly alongside this material page (via Continue with Google or your student details). Once signed in, the download button unlocks immediately and saves the PDF to your cloud My Account locker.`,
    },
  ];
}
