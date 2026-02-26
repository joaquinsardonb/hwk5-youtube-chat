// YouTube / channel JSON tools for the chat. Required names: generateImage, plot_metric_vs_time, play_video, compute_stats_json

const API = process.env.REACT_APP_API_URL || '';

const numericValues = (videos, field) => {
  const key = resolveNumericField(videos, field);
  return videos.map((v) => parseFloat(v[key])).filter((v) => !isNaN(v));
};

function resolveNumericField(videos, name) {
  if (!videos?.length || !name) return name;
  const first = videos[0];
  const keys = Object.keys(first);
  if (keys.includes(name)) return name;
  const norm = (s) => String(s).toLowerCase().replace(/[\s_-]+/g, '');
  const target = norm(name);
  return keys.find((k) => norm(k) === target) || name;
}

const median = (sorted) =>
  sorted.length % 2 === 0
    ? (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
    : sorted[Math.floor(sorted.length / 2)];

const fmt = (n) => (typeof n === 'number' && !isNaN(n) ? +n.toFixed(4) : n);

export const YOUTUBE_TOOL_DECLARATIONS = [
  {
    name: 'generateImage',
    description:
      'Generate an image in the chat based on a text prompt and an optional anchor image that the user has dragged in. Use when the user asks to create, generate, or modify an image. If the user attached an image, use it as the anchor/reference.',
    parameters: {
      type: 'OBJECT',
      properties: {
        text_prompt: {
          type: 'STRING',
          description: 'The text description of the image to generate (e.g. "a sunset over mountains", "make it look like a painting").',
        },
      },
      required: ['text_prompt'],
    },
  },
  {
    name: 'plot_metric_vs_time',
    description:
      'Plot any numeric field (view_count, like_count, comment_count, duration_seconds, etc.) vs time (release_date) for the channel videos. Use when the user asks for a chart, graph, or trend over time of a metric. The channel JSON must be loaded in the chat.',
    parameters: {
      type: 'OBJECT',
      properties: {
        metric_field: {
          type: 'STRING',
          description:
            'Exact numeric field name from the channel JSON, e.g. view_count, like_count, comment_count, duration_seconds.',
        },
      },
      required: ['metric_field'],
    },
  },
  {
    name: 'play_video',
    description:
      'Show a clickable video card (title + thumbnail) that opens the YouTube video in a new tab. Use when the user asks to "play", "open", or "watch" a video from the loaded channel data. The user can specify the video by title (e.g. "the asbestos video"), by ordinal (e.g. "first video", "second video"), or by "most viewed".',
    parameters: {
      type: 'OBJECT',
      properties: {
        video_identifier: {
          type: 'STRING',
          description:
            'How to select the video: a substring of the title (e.g. "asbestos"), an ordinal like "first", "second", "1", "2", or "most viewed" for the video with highest view_count.',
        },
      },
      required: ['video_identifier'],
    },
  },
  {
    name: 'compute_stats_json',
    description:
      'Compute mean, median, std, min, and max for any numeric field in the channel JSON (e.g. view_count, like_count, comment_count, duration_seconds). Call this when the user asks for statistics, average, or distribution of a numeric column.',
    parameters: {
      type: 'OBJECT',
      properties: {
        field_name: {
          type: 'STRING',
          description:
            'Exact numeric field name from the channel JSON, e.g. view_count, like_count, comment_count, duration_seconds.',
        },
      },
      required: ['field_name'],
    },
  },
];

/**
 * Execute a YouTube tool. For generateImage, pass anchorImage and call the API (async).
 * Others are sync and operate on videos array.
 */
export async function executeYouTubeTool(toolName, args, videos, anchorImage) {
  switch (toolName) {
    case 'compute_stats_json': {
      const field = resolveNumericField(videos, args.field_name);
      const vals = numericValues(videos, field);
      if (!vals.length)
        return {
          error: `No numeric values for "${field}". Available: ${videos.length ? Object.keys(videos[0]).join(', ') : 'none'}`,
        };
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const sorted = [...vals].sort((a, b) => a - b);
      const variance = vals.reduce((a, b) => a + (b - mean) ** 2, 0) / vals.length;
      return {
        field_name: field,
        count: vals.length,
        mean: fmt(mean),
        median: fmt(median(sorted)),
        std: fmt(Math.sqrt(variance)),
        min: Math.min(...vals),
        max: Math.max(...vals),
      };
    }

    case 'play_video': {
      const id = (args.video_identifier || '').trim().toLowerCase();
      if (!videos?.length) return { error: 'No channel data loaded. Ask the user to drag a channel JSON file into the chat.' };
      let selected = null;
      if (id === 'most viewed' || id === 'most viewed video') {
        selected = [...videos].sort((a, b) => (b.view_count || 0) - (a.view_count || 0))[0];
      } else if (/^(first|1|1st)$/.test(id)) {
        selected = videos[0];
      } else if (/^(second|2|2nd)$/.test(id)) {
        selected = videos[1];
      } else if (/^(third|3|3rd)$/.test(id)) {
        selected = videos[2];
      } else {
        const ord = parseInt(id, 10);
        if (!isNaN(ord) && ord >= 1 && ord <= videos.length) selected = videos[ord - 1];
        else selected = videos.find((v) => (v.title || '').toLowerCase().includes(id));
      }
      if (!selected)
        return { error: `No video matched "${args.video_identifier}". Try "first", "most viewed", or part of a title.` };
      return {
        _chartType: 'play_video',
        videoId: selected.video_id,
        title: selected.title,
        thumbnailUrl: selected.thumbnail_url,
        url: selected.video_url || `https://www.youtube.com/watch?v=${selected.video_id}`,
      };
    }

    case 'plot_metric_vs_time': {
      const field = resolveNumericField(videos, args.metric_field);
      const withDate = videos
        .map((v) => ({
          date: v.release_date ? v.release_date.slice(0, 10) : null,
          value: parseFloat(v[field]),
        }))
        .filter((d) => d.date && !isNaN(d.value))
        .sort((a, b) => a.date.localeCompare(b.date));
      if (!withDate.length)
        return {
          error: `No valid date + ${field} data. Available fields: ${videos.length ? Object.keys(videos[0]).join(', ') : 'none'}`,
        };
      return {
        _chartType: 'metric_vs_time',
        metric: field,
        data: withDate.map((d) => ({ date: d.date, value: d.value, [field]: d.value })),
      };
    }

    case 'generateImage': {
      const prompt = args.text_prompt || 'an image';
      const res = await fetch(`${API}/api/generate-image`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          anchorImageBase64: anchorImage?.data || null,
          mimeType: anchorImage?.mimeType || 'image/png',
        }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data.error || 'Image generation failed' };
      return {
        _chartType: 'generated_image',
        imageBase64: data.imageBase64,
        mimeType: data.mimeType || 'image/png',
      };
    }

    default:
      return { error: `Unknown tool: ${toolName}` };
  }
}
