import express from 'express';
import { db } from '../db/database.js';

const router = express.Router();

// GET all messages with filtering by type, company, or private conversation
router.get('/messages', (req, res) => {
  try {
    const { type = 'common', company_id, user_id, with_user_id, category } = req.query;
    const allMessages = db.getMessages();

    // 1. Filter by Company (allow backward compatibility with default)
    let filtered = allMessages.filter(m => {
      if (!company_id) return true;
      return !m.company_id || m.company_id === company_id || m.company_id === 'comp-acme-default';
    });

    // 2. Filter by Chat Type (common or private)
    if (type === 'common') {
      filtered = filtered.filter(m => m.type === 'common');
    } else if (type === 'private') {
      filtered = filtered.filter(m => m.type === 'private');

      if (user_id && with_user_id) {
        // Specific 1-on-1 direct conversation
        filtered = filtered.filter(m =>
          (m.sender_id === user_id && m.receiver_id === with_user_id) ||
          (m.sender_id === with_user_id && m.receiver_id === user_id)
        );
      } else if (user_id) {
        // All private conversations involving this user
        filtered = filtered.filter(m => m.sender_id === user_id || m.receiver_id === user_id);
      }
    }

    // 3. Optional category filter (general, work_assignment, doubt)
    if (category) {
      filtered = filtered.filter(m => m.category === category);
    }

    // Sort chronologically ascending
    filtered.sort((a, b) => new Date(a.created_at) - new Date(b.created_at));

    res.json({
      success: true,
      count: filtered.length,
      data: filtered
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// POST send new chat message (common or private, with optional work assignment or doubt)
router.post('/messages', (req, res) => {
  try {
    const {
      type = 'common',
      category = 'general',
      sender_id,
      sender_name,
      sender_role = 'employee',
      receiver_id,
      receiver_name,
      content,
      task_title,
      priority = 'Normal',
      assigned_to,
      assigned_to_name,
      task_status = 'Pending',
      doubt_topic,
      company_id = 'comp-acme-default'
    } = req.body;

    if (!sender_id || !sender_name) {
      return res.status(400).json({ success: false, error: 'Sender identity (ID and Name) is required.' });
    }

    if (type === 'private' && !receiver_id) {
      return res.status(400).json({ success: false, error: 'Receiver ID is required for private direct messages.' });
    }

    if (!content?.trim() && !task_title?.trim() && !doubt_topic?.trim()) {
      return res.status(400).json({ success: false, error: 'Message content, task title, or doubt topic is required.' });
    }

    const newMsg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
      type, // 'common' | 'private'
      category, // 'general' | 'work_assignment' | 'doubt'
      company_id,
      sender_id,
      sender_name,
      sender_role,
      receiver_id: receiver_id || null,
      receiver_name: receiver_name || null,
      content: content ? content.trim() : (task_title ? `Assigned task: ${task_title}` : `Question: ${doubt_topic}`),
      
      // Work Assignment specific fields
      task_title: task_title ? task_title.trim() : null,
      priority: priority || 'Normal',
      assigned_to: assigned_to || null,
      assigned_to_name: assigned_to_name || null,
      task_status: category === 'work_assignment' ? task_status : null,
      
      // Doubt / Clarification specific fields
      doubt_topic: doubt_topic ? doubt_topic.trim() : null,
      is_resolved: false,
      resolution: null,
      resolved_by: null,
      resolved_at: null,

      created_at: new Date().toISOString()
    };

    db.saveMessage(newMsg);

    // Record helpful timeline activity
    if (category === 'work_assignment') {
      db.addActivity(
        `Work Assigned: ${newMsg.task_title}`,
        `${sender_name} assigned task to ${assigned_to_name || 'team'} [Priority: ${priority}]`,
        'chat'
      );
    } else if (category === 'doubt') {
      db.addActivity(
        `Doubt Posted: ${newMsg.doubt_topic}`,
        `${sender_name} asked for clarification: "${newMsg.doubt_topic}"`,
        'chat'
      );
    }

    res.status(201).json({
      success: true,
      message: 'Message sent successfully.',
      data: newMsg
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// PATCH update message (e.g. resolve doubt, update task status)
router.patch('/messages/:id', (req, res) => {
  try {
    const { id } = req.params;
    const { task_status, is_resolved, resolution, resolved_by } = req.body;

    const existing = db.getMessageById(id);
    if (!existing) {
      return res.status(404).json({ success: false, error: 'Chat message not found.' });
    }

    const updates = {};

    if (task_status !== undefined) {
      updates.task_status = task_status;
      if (task_status === 'Completed') {
        updates.completed_at = new Date().toISOString();
        updates.completed_by = resolved_by || existing.assigned_to_name || 'Assignee';
        db.addActivity(
          `Task Completed: ${existing.task_title || 'Assigned Work'}`,
          `Marked completed by ${updates.completed_by}`,
          'chat'
        );
      }
    }

    if (is_resolved !== undefined) {
      updates.is_resolved = Boolean(is_resolved);
      if (updates.is_resolved) {
        updates.resolution = resolution || 'Clarified by team.';
        updates.resolved_by = resolved_by || 'Colleague';
        updates.resolved_at = new Date().toISOString();
        db.addActivity(
          `Doubt Resolved: ${existing.doubt_topic || 'Clarification'}`,
          `Clarified by ${updates.resolved_by}: "${updates.resolution}"`,
          'chat'
        );
      }
    }

    const updated = db.updateMessage(id, updates);

    res.json({
      success: true,
      message: 'Message status updated successfully.',
      data: updated
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// GET users available for chat (colleagues & admins)
router.get('/users', (req, res) => {
  try {
    const { company_id, current_user_id } = req.query;
    const compId = company_id || 'comp-acme-default';

    // 1. Employees in this company
    const employees = db.getEmployees().filter(e => {
      if (!e.company_id) return compId === 'comp-acme-default';
      return e.company_id === compId;
    });

    // 2. Administrators
    const settings = db.getSettings();
    const adminUser = {
      id: 'admin-01',
      name: settings.admin_name || 'HR & Workspace Admin',
      email: settings.admin_email || 'admin@worktrack.co',
      role: 'admin',
      designation: settings.admin_role_title || 'HR & Operations Director',
      department: settings.admin_department || 'Executive Administration',
      avatar_color: '#8B5CF6',
      is_online: true
    };

    // Format all participants
    const userList = [
      adminUser,
      ...employees.map(e => ({
        id: e.id,
        name: e.full_name,
        email: e.email,
        phone: e.phone_number,
        role: 'employee',
        designation: e.designation || 'Staff',
        department: e.department || 'General',
        avatar_color: e.avatar_color || '#3B82F6',
        is_online: true
      }))
    ];

    // Compute unread or recent message snippet for current user
    const allMessages = db.getMessages().filter(m => m.type === 'private');

    const result = userList
      .filter(u => u.id !== current_user_id) // don't list self
      .map(u => {
        // find latest private message between current_user_id and u.id
        const conversation = allMessages.filter(m =>
          (m.sender_id === current_user_id && m.receiver_id === u.id) ||
          (m.sender_id === u.id && m.receiver_id === current_user_id)
        );
        const lastMsg = conversation[conversation.length - 1] || null;

        return {
          ...u,
          last_message: lastMsg ? {
            content: lastMsg.content,
            category: lastMsg.category,
            created_at: lastMsg.created_at,
            sender_id: lastMsg.sender_id
          } : null,
          total_exchanged: conversation.length
        };
      });

    res.json({
      success: true,
      count: result.length,
      data: result
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

export default router;
