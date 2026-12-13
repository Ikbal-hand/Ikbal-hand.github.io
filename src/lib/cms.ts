import { createReader } from '@keystatic/core/reader';
import keystaticConfig from '../../keystatic.config';
import { renderMarkdocContent } from './markdoc';

const reader = createReader(process.cwd(), keystaticConfig);

export async function getProfile() {
  return reader.singletons.profile.readOrThrow();
}

export async function getSiteSettings() {
  return reader.singletons.siteSettings.readOrThrow();
}

export async function getServices() {
  return reader.singletons.services.readOrThrow();
}

export async function getProjects() {
  const items = await reader.collections.projects.all();
  return items
    .map((item) => ({
      slug: item.slug,
      ...item.entry,
    }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getProjectBySlug(slug: string) {
  const entry = await reader.collections.projects.read(slug);
  if (!entry) return null;
  const html = await renderMarkdocContent(entry.content);
  return {
    slug,
    ...entry,
    html,
  };
}

export async function getExperiences() {
  const items = await reader.collections.experiences.all();
  return items
    .map((item) => ({
      slug: item.slug,
      ...item.entry,
    }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getResearchList() {
  const items = await reader.collections.research.all();
  return items
    .map((item) => ({
      slug: item.slug,
      ...item.entry,
    }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getResearchBySlug(slug: string) {
  const entry = await reader.collections.research.read(slug);
  if (!entry) return null;
  const html = await renderMarkdocContent(entry.content);
  return {
    slug,
    ...entry,
    html,
  };
}

export async function getSkills() {
  const items = await reader.collections.skills.all();
  return items
    .map((item) => ({
      slug: item.slug,
      ...item.entry,
    }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getEducation() {
  const items = await reader.collections.education.all();
  return items
    .map((item) => ({
      slug: item.slug,
      ...item.entry,
    }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getCredentials() {
  const items = await reader.collections.credentials.all();
  return items
    .map((item) => ({
      slug: item.slug,
      ...item.entry,
    }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getPosts(includeDrafts = false) {
  const items = await reader.collections.posts.all();
  return items
    .map((item) => ({
      slug: item.slug,
      ...item.entry,
    }))
    .filter((post) => includeDrafts || !post.draft)
    .sort((a, b) => {
      const dateA = a.publishedDate ? new Date(a.publishedDate).getTime() : 0;
      const dateB = b.publishedDate ? new Date(b.publishedDate).getTime() : 0;
      return dateB - dateA;
    });
}

export async function getPostBySlug(slug: string) {
  const entry = await reader.collections.posts.read(slug);
  if (!entry) return null;
  const html = await renderMarkdocContent(entry.content);
  return {
    slug,
    ...entry,
    html,
  };
}

export async function getCatalogItems() {
  const items = await reader.collections.catalog.all();
  return items
    .map((item) => ({
      slug: item.slug,
      ...item.entry,
    }))
    .sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
}

export async function getCatalogItemBySlug(slug: string) {
  const entry = await reader.collections.catalog.read(slug);
  if (!entry) return null;
  const html = await renderMarkdocContent(entry.content);
  return {
    slug,
    ...entry,
    html,
  };
}
