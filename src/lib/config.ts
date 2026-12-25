const env = import.meta.env;

export const config = {
  donateUrl: (env.VITE_DONATE_URL as string | undefined) ?? '',
  repoUrl: (env.VITE_REPO_URL as string | undefined) ?? '',
  /** Who runs the site, named in the privacy notice, e.g. "Joe Collins, Bucharest, Romania" */
  operatorName: (env.VITE_OPERATOR_NAME as string | undefined) ?? '',
};

/** Optional yearly reminder emails. Set VITE_REMINDERS=on once the reminder email settings are in place on Netlify. */
export const remindersEnabled = env.VITE_REMINDERS === 'on';
