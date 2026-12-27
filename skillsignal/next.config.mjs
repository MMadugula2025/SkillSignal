// The How it works page counts jobs on the server, so Vercel must ship the job file with it.
export default {
  outputFileTracingIncludes: { "/how-it-works": ["./public/jobs.json"] },
};
