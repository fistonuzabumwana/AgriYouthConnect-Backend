/**
 * Submit verified farming guides and tutorials to the platform
 */
async function submitKnowledge(req, res) {
  try {
    const { title, content, crop_category } = req.body;

    if (!title || !content || !crop_category) {
      return res.status(400).json({
        error: 'Required guide attributes missing: title, content, crop_category.'
      });
    }

    return res.status(201).json({
      message: 'Agricultural training article submitted for administrative verification.',
      article: {
        title,
        content,
        crop_category,
        submitted_by: req.user.id,
        status: 'PENDING_APPROVAL'
      }
    });
  } catch (error) {
    console.error('Failed to submit farming guide:', error);
    return res.status(500).json({ error: 'Internal gateway error submitting farming guide.' });
  }
}

module.exports = {
  submitKnowledge,
};
