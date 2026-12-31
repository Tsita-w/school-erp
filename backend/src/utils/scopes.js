// SQL condition on the alias "st" (students) limiting which students a user may see
const studentScope = (user, params) => {
  switch (user.role) {
    case 'super_admin':
    case 'school_admin':
    case 'principal':
      return 'TRUE';
    case 'teacher':
      params.push(user.id);
      return `st.section_id IN (
        SELECT ta.section_id FROM teacher_assignments ta
        JOIN teachers t ON t.id = ta.teacher_id
        WHERE t.user_id = $${params.length})`;
    case 'student':
      params.push(user.id);
      return `st.user_id = $${params.length}`;
    case 'parent':
      params.push(user.id);
      return `st.id IN (
        SELECT sg.student_id FROM student_guardians sg
        JOIN guardians g ON g.id = sg.guardian_id
        WHERE g.user_id = $${params.length})`;
    default:
      return 'FALSE';
  }
};

module.exports = { studentScope };