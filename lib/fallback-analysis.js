export function fallbackAnalysis(submission) {
  return {
    fallback: true,
    companyName: submission.companyName || 'Your Startup',
    score: 74,
    sector: submission.sector || 'B2B SaaS',
    businessModel: 'Subscription',
    marketSize: '$2.4B (category estimate)',
    tags: ['Technical founder', 'Early signal', 'Nordic', 'Defensible positioning'],
    strengths: ['Clear buyer persona', 'Credible technical approach', 'Early traction signal'],
    risks: ['Distribution strategy unclear', 'Competitive category'],
    founderAnalysis: 'The submission suggests credible founder-market fit; a first call would clarify the team background and go-to-market thinking.',
    memo: `${submission.companyName || 'Your Startup'} operates in the ${submission.sector || 'technology'} space with an approach that combines a credible technical wedge and an early market signal. The submission points to a clear buyer problem, though the go-to-market depth and capital efficiency picture would need validation on a first call. In the Nordic early-stage context, we'd expect to see sharper evidence of repeatable sales motion within six months of seed deployment, and a defined path to international distribution. The team appears positioned to execute the technical roadmap; the primary open questions are commercial, not engineering. Overall this is a submission we'd bring to a Monday partner meeting for further discussion.`,
  };
}
