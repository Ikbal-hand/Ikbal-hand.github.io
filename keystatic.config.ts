import { config, fields, collection, singleton } from '@keystatic/core';

export default config({
  storage: {
    kind: 'local',
    // When deploying to production with live GitHub-backed CMS editing:
    // kind: 'github',
    // repo: 'Ikbal-hand/portofolio-cms',
  },
  ui: {
    brand: {
      name: 'Ikbal Portfolio CMS',
    },
    navigation: {
      'Identity & Settings': ['profile', 'siteSettings', 'services'],
      'Store & Offerings': ['catalog'],
      'Portfolio Showcase': ['projects', 'experiences', 'research'],
      'Background & Skills': ['skills', 'education', 'credentials'],
      Publishing: ['posts'],
    },
  },
  singletons: {
    profile: singleton({
      label: 'Profile & Hero',
      path: 'src/content/singletons/profile',
      format: { data: 'json' },
      schema: {
        fullName: fields.text({ label: 'Full Name' }),
        shortName: fields.text({ label: 'Short Name' }),
        brandHandle: fields.text({ label: 'Brand Handle (Navbar)' }),
        headline: fields.text({ label: 'Hero Headline' }),
        tagline: fields.text({ label: 'Role / Tagline' }),
        summary: fields.text({ label: 'Summary', multiline: true }),
        aboutExtended: fields.text({ label: 'Extended Bio', multiline: true }),
        avatar: fields.image({
          label: 'Avatar Photo',
          directory: 'public/images/profile',
          publicPath: '/images/profile/',
        }),
        location: fields.text({ label: 'Location' }),
        email: fields.text({ label: 'Email' }),
        phone: fields.text({ label: 'Phone' }),
        whatsappUrl: fields.text({ label: 'WhatsApp URL' }),
        resumeUrl: fields.text({ label: 'Resume / CV URL' }),
        availabilityStatus: fields.select({
          label: 'Availability Status',
          options: [
            { label: 'Open to Work', value: 'open' },
            { label: 'Available for Freelance', value: 'freelance' },
            { label: 'Currently Occupied', value: 'busy' },
          ],
          defaultValue: 'open',
        }),
        availabilityText: fields.text({ label: 'Availability Label' }),
        highlights: fields.array(
          fields.object({
            value: fields.text({ label: 'Metric Value' }),
            label: fields.text({ label: 'Label' }),
            sublabel: fields.text({ label: 'Sublabel' }),
          }),
          {
            label: 'Hero Highlights',
            itemLabel: (props) => props.fields.label.value || 'Highlight',
          }
        ),
        socials: fields.array(
          fields.object({
            platform: fields.text({ label: 'Platform' }),
            label: fields.text({ label: 'Display Label' }),
            url: fields.text({ label: 'URL' }),
          }),
          {
            label: 'Social Links',
            itemLabel: (props) => props.fields.label.value || 'Social',
          }
        ),
      },
    }),

    siteSettings: singleton({
      label: 'Site Settings',
      path: 'src/content/singletons/site-settings',
      format: { data: 'json' },
      schema: {
        siteTitle: fields.text({ label: 'Site Title' }),
        siteDescription: fields.text({ label: 'Site Meta Description', multiline: true }),
        siteUrl: fields.text({ label: 'Production Site URL (for Canonical & Sitemap)' }),
        keywords: fields.text({ label: 'SEO Keywords (comma-separated)', multiline: true }),
        ogImage: fields.image({
          label: 'Default Social Share Image (1200x630)',
          directory: 'public/images/seo',
          publicPath: '/images/seo/',
        }),
        footerNote: fields.text({ label: 'Footer Note' }),
        showProjects: fields.checkbox({ label: 'Show Projects Section', defaultValue: true }),
        showStore: fields.checkbox({ label: 'Show Store (Products & Services)', defaultValue: true }),
        showExperience: fields.checkbox({ label: 'Show Experience Section', defaultValue: true }),
        showResearch: fields.checkbox({ label: 'Show Security Research Section', defaultValue: true }),
        showSkills: fields.checkbox({ label: 'Show Skills Section', defaultValue: true }),
        showServices: fields.checkbox({ label: 'Show Services Section', defaultValue: true }),
        showCredentials: fields.checkbox({ label: 'Show Education & Credentials', defaultValue: true }),
        showWriting: fields.checkbox({ label: 'Show Writing Section', defaultValue: true }),
      },
    }),

    services: singleton({
      label: 'Services & Capabilities',
      path: 'src/content/singletons/services',
      format: { data: 'json' },
      schema: {
        heading: fields.text({ label: 'Section Heading' }),
        subheading: fields.text({ label: 'Section Subheading', multiline: true }),
        items: fields.array(
          fields.object({
            title: fields.text({ label: 'Service Title' }),
            tag: fields.text({ label: 'Category Tag' }),
            description: fields.text({ label: 'Description', multiline: true }),
            deliverables: fields.array(fields.text({ label: 'Deliverable' }), {
              label: 'Key Deliverables',
              itemLabel: (props) => props.value || 'Deliverable',
            }),
          }),
          {
            label: 'Capabilities',
            itemLabel: (props) => props.fields.title.value || 'Service',
          }
        ),
      },
    }),
  },

  collections: {
    projects: collection({
      label: 'Projects',
      slugField: 'title',
      path: 'src/content/projects/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Project Title' } }),
        tagline: fields.text({ label: 'Short Summary', multiline: true }),
        category: fields.select({
          label: 'Category',
          options: [
            { label: 'SaaS Platform', value: 'saas' },
            { label: 'Web Application', value: 'web' },
            { label: 'Mobile (Android)', value: 'mobile' },
            { label: 'Freelance Project', value: 'freelance' },
            { label: 'Cybersecurity / VAPT', value: 'security' },
            { label: 'Machine Learning', value: 'ml' },
          ],
          defaultValue: 'saas',
        }),
        status: fields.select({
          label: 'Status',
          options: [
            { label: 'Production', value: 'Production' },
            { label: 'Active', value: 'Active' },
            { label: 'Completed', value: 'Completed' },
            { label: 'Research', value: 'Research' },
          ],
          defaultValue: 'Production',
        }),
        featured: fields.checkbox({ label: 'Featured on Home', defaultValue: true }),
        order: fields.integer({ label: 'Display Order', defaultValue: 10 }),
        period: fields.text({ label: 'Period' }),
        role: fields.text({ label: 'Role' }),
        client: fields.text({ label: 'Client / Context' }),
        coverImage: fields.image({
          label: 'Cover Image',
          directory: 'public/images/projects',
          publicPath: '/images/projects/',
        }),
        metrics: fields.array(
          fields.object({
            value: fields.text({ label: 'Value' }),
            label: fields.text({ label: 'Label' }),
          }),
          {
            label: 'Impact Metrics',
            itemLabel: (props) =>
              `${props.fields.value.value || ''} ${props.fields.label.value || 'Metric'}`.trim(),
          }
        ),
        techStack: fields.array(fields.text({ label: 'Technology' }), {
          label: 'Tech Stack',
          itemLabel: (props) => props.value || 'Tech',
        }),
        liveUrl: fields.text({ label: 'Live URL' }),
        repoUrl: fields.text({ label: 'Repository URL' }),
        content: fields.markdoc({
          label: 'Case Study Content',
          extension: 'md',
        }),
      },
    }),

    experiences: collection({
      label: 'Work Experience',
      slugField: 'role',
      path: 'src/content/experiences/*',
      format: { data: 'json' },
      schema: {
        role: fields.slug({ name: { label: 'Role / Position' } }),
        company: fields.text({ label: 'Company / Organization' }),
        location: fields.text({ label: 'Location' }),
        period: fields.text({ label: 'Period' }),
        employmentType: fields.select({
          label: 'Employment Type',
          options: [
            { label: 'Founder', value: 'Founder' },
            { label: 'Full-time', value: 'Full-time' },
            { label: 'Contract', value: 'Contract' },
            { label: 'Internship', value: 'Internship' },
            { label: 'Freelance', value: 'Freelance' },
            { label: 'Organization', value: 'Organization' },
          ],
          defaultValue: 'Full-time',
        }),
        current: fields.checkbox({ label: 'Current Role', defaultValue: false }),
        order: fields.integer({ label: 'Display Order', defaultValue: 10 }),
        summary: fields.text({ label: 'Summary', multiline: true }),
        achievements: fields.array(
          fields.text({ label: 'Achievement', multiline: true }),
          {
            label: 'Key Achievements',
            itemLabel: (props) => (props.value ? props.value.slice(0, 48) : 'Achievement'),
          }
        ),
        techStack: fields.array(fields.text({ label: 'Tech' }), {
          label: 'Tech Stack',
          itemLabel: (props) => props.value || 'Tech',
        }),
      },
    }),

    research: collection({
      label: 'Security & Research',
      slugField: 'title',
      path: 'src/content/research/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        subtitle: fields.text({ label: 'Subtitle' }),
        coAuthors: fields.text({ label: 'Co-Authors' }),
        targetSystem: fields.text({ label: 'Target System' }),
        methodology: fields.text({ label: 'Methodology' }),
        date: fields.text({ label: 'Date / Year' }),
        featured: fields.checkbox({ label: 'Featured on Home', defaultValue: true }),
        order: fields.integer({ label: 'Display Order', defaultValue: 1 }),
        stats: fields.array(
          fields.object({
            value: fields.text({ label: 'Stat Value' }),
            label: fields.text({ label: 'Stat Label' }),
          }),
          {
            label: 'Key Findings Stats',
            itemLabel: (props) =>
              `${props.fields.value.value || ''} ${props.fields.label.value || 'Stat'}`.trim(),
          }
        ),
        tags: fields.array(fields.text({ label: 'Tag' }), {
          label: 'Tags',
          itemLabel: (props) => props.value || 'Tag',
        }),
        content: fields.markdoc({
          label: 'Full Write-up',
          extension: 'md',
        }),
      },
    }),

    skills: collection({
      label: 'Skills Matrix',
      slugField: 'category',
      path: 'src/content/skills/*',
      format: { data: 'json' },
      schema: {
        category: fields.slug({ name: { label: 'Category Name' } }),
        description: fields.text({ label: 'Category Description' }),
        order: fields.integer({ label: 'Display Order', defaultValue: 10 }),
        items: fields.array(
          fields.object({
            name: fields.text({ label: 'Skill / Tool' }),
            level: fields.select({
              label: 'Proficiency',
              options: [
                { label: 'Core', value: 'Core' },
                { label: 'Proficient', value: 'Proficient' },
                { label: 'Familiar', value: 'Familiar' },
              ],
              defaultValue: 'Core',
            }),
          }),
          {
            label: 'Skills',
            itemLabel: (props) => props.fields.name.value || 'Skill',
          }
        ),
      },
    }),

    education: collection({
      label: 'Education',
      slugField: 'institution',
      path: 'src/content/education/*',
      format: { data: 'json' },
      schema: {
        institution: fields.slug({ name: { label: 'Institution' } }),
        degree: fields.text({ label: 'Degree' }),
        field: fields.text({ label: 'Field of Study' }),
        period: fields.text({ label: 'Period' }),
        gpa: fields.text({ label: 'GPA' }),
        order: fields.integer({ label: 'Display Order', defaultValue: 1 }),
        highlights: fields.array(
          fields.text({ label: 'Highlight', multiline: true }),
          {
            label: 'Academic Highlights',
            itemLabel: (props) => (props.value ? props.value.slice(0, 48) : 'Highlight'),
          }
        ),
      },
    }),

    credentials: collection({
      label: 'Certificates & Orgs',
      slugField: 'title',
      path: 'src/content/credentials/*',
      format: { data: 'json' },
      schema: {
        title: fields.slug({ name: { label: 'Title' } }),
        kind: fields.select({
          label: 'Type',
          options: [
            { label: 'Certificate', value: 'Certificate' },
            { label: 'Organization', value: 'Organization' },
            { label: 'Award', value: 'Award' },
          ],
          defaultValue: 'Certificate',
        }),
        issuer: fields.text({ label: 'Issuer / Organization' }),
        period: fields.text({ label: 'Period' }),
        credentialUrl: fields.text({ label: 'Credential URL' }),
        description: fields.text({ label: 'Description', multiline: true }),
        order: fields.integer({ label: 'Display Order', defaultValue: 10 }),
      },
    }),

    posts: collection({
      label: 'Writing / Notes',
      slugField: 'title',
      path: 'src/content/posts/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Article Title' } }),
        excerpt: fields.text({ label: 'Excerpt', multiline: true }),
        publishedDate: fields.date({ label: 'Published Date' }),
        category: fields.select({
          label: 'Category',
          options: [
            { label: 'Engineering', value: 'Engineering' },
            { label: 'Architecture', value: 'Architecture' },
            { label: 'Cybersecurity', value: 'Cybersecurity' },
            { label: 'Career', value: 'Career' },
          ],
          defaultValue: 'Engineering',
        }),
        readingTime: fields.text({ label: 'Reading Time' }),
        draft: fields.checkbox({ label: 'Draft (Hide from site)', defaultValue: false }),
        tags: fields.array(fields.text({ label: 'Tag' }), {
          label: 'Tags',
          itemLabel: (props) => props.value || 'Tag',
        }),
        content: fields.markdoc({
          label: 'Article Content',
          extension: 'md',
        }),
      },
    }),

    catalog: collection({
      label: 'Products & Services',
      slugField: 'title',
      path: 'src/content/catalog/*',
      format: { contentField: 'content' },
      schema: {
        title: fields.slug({ name: { label: 'Product / Service Name' } }),
        kind: fields.select({
          label: 'Type',
          options: [
            { label: 'Product / Barang', value: 'product' },
            { label: 'Service / Jasa', value: 'service' },
          ],
          defaultValue: 'service',
        }),
        tagline: fields.text({ label: 'Short Pitch', multiline: true }),
        price: fields.text({ label: 'Price (e.g. Rp 1.500.000 / Mulai Rp 500rb)' }),
        priceNote: fields.text({ label: 'Unit / Billing Note (e.g. Per project, One-time, / bulan)' }),
        badge: fields.text({ label: 'Highlight Badge (optional)' }),
        available: fields.checkbox({ label: 'Available / Open for Order', defaultValue: true }),
        featured: fields.checkbox({ label: 'Show on Homepage', defaultValue: true }),
        order: fields.integer({ label: 'Display Order', defaultValue: 10 }),
        coverImage: fields.image({
          label: 'Product / Service Image',
          directory: 'public/images/store',
          publicPath: '/images/store/',
        }),
        features: fields.array(fields.text({ label: 'Included Feature / Spec' }), {
          label: 'What Is Included',
          itemLabel: (props) => props.value || 'Feature',
        }),
        ctaLabel: fields.text({ label: 'Order Button Text', defaultValue: 'Order via WhatsApp' }),
        orderUrl: fields.text({ label: 'Custom Checkout URL (leave blank for auto WhatsApp)' }),
        content: fields.markdoc({
          label: 'Full Description & Terms',
          extension: 'md',
        }),
      },
    }),
  },
});
