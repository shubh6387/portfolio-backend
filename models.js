const mongoose = require('mongoose');

// Resume Schemas
const ProjectSchema = new mongoose.Schema({
  name: { type: String, required: true },
  url: String,
  description: { type: String, required: true },
  technologies: [String],
  responsibilities: [String]
});

const ExperienceSchema = new mongoose.Schema({
  company: { type: String, required: true },
  role: { type: String, required: true },
  duration: { type: String, required: true },
  projects: [ProjectSchema]
});

const EducationSchema = new mongoose.Schema({
  degree: { type: String, required: true },
  institution: { type: String, required: true },
  duration: { type: String, required: true }
});

const ResumeSchema = new mongoose.Schema({
  profile: {
    name: { type: String, required: true },
    title: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    linkedin: String,
    github: String,
    summary: { type: String, required: true },
    resumeUrl: String
  },
  skills: {
    languages: [String],
    frontend: [String],
    backend: [String],
    databases: [String],
    tools: [String]
  },
  experience: [ExperienceSchema],
  education: [EducationSchema],
  achievements: [String]
}, { timestamps: true });

// Contact Message Schema
const ContactMessageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  subject: { type: String },
  message: { type: String, required: true }
}, { timestamps: true });

const Resume = mongoose.model('Resume', ResumeSchema);
const ContactMessage = mongoose.model('ContactMessage', ContactMessageSchema);

module.exports = {
  Resume,
  ContactMessage
};
