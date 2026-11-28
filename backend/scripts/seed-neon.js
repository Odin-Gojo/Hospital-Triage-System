import { pool } from '../config/db.js';

async function seed() {
  await pool.query(`
    WITH hosp AS (
      INSERT INTO hospitals (name, address, contact, emergency_contact, status, rating)
      SELECT 'Aarogya Metro General Hospital', '100 Rajpath Road, New Delhi - 110001',
             '+91 11 2345 6789', '+91 11 1066 0000', 'active', 4.8
      WHERE NOT EXISTS (SELECT 1 FROM hospitals WHERE name = 'Aarogya Metro General Hospital')
      RETURNING id
    ),
    hospital AS (
      SELECT id FROM hosp
      UNION ALL
      SELECT id FROM hospitals WHERE name = 'Aarogya Metro General Hospital'
    ),
    departments AS (
      INSERT INTO departments (hospital_id, name, description, icon, color, status)
      SELECT h.id, d.name, d.description, d.icon, d.color, 'active'
      FROM hospital h
      CROSS JOIN (VALUES
        ('Cardiology', 'Advanced diagnosis and cardiovascular care.', 'HeartPulse', 'rose'),
        ('Pediatrics', 'Preventive care and child wellness.', 'Baby', 'cyan'),
        ('Orthopedics', 'Bone fractures and musculoskeletal care.', 'Bone', 'amber'),
        ('General Medicine', 'Primary care and chronic disease management.', 'Stethoscope', 'teal')
      ) AS d(name, description, icon, color)
      WHERE NOT EXISTS (
        SELECT 1 FROM departments dep
        WHERE dep.hospital_id = h.id AND dep.name = d.name
      )
      RETURNING id
    )
    SELECT 1;
  `);

  const hospital = await pool.query(
    `SELECT id FROM hospitals WHERE name = 'Aarogya Metro General Hospital' LIMIT 1`
  );
  const hospitalId = hospital.rows[0].id;
  const doctors = [
    ['Dr. Rajesh Kumar', 'Cardiology', 'MD, DM (Cardiology) - Senior Consultant Cardiologist', 700, 'OPD 302 (3rd Floor)', 12, 'https://images.unsplash.com/photo-1622253692010-333f2da6031d?auto=format&fit=crop&w=400&q=80'],
    ['Dr. Priya Patel', 'Pediatrics', 'MD (Pediatrics), DCH - Pediatric Fellowship', 500, 'OPD 105 (1st Floor)', 10, 'https://images.unsplash.com/photo-1594824813512-25916f1947e4?auto=format&fit=crop&w=400&q=80'],
    ['Dr. Suresh Iyer', 'General Medicine', 'MBBS, MD (Internal Medicine) - JIPMER', 400, 'OPD 204 (2nd Floor)', 8, 'https://images.unsplash.com/photo-1537368910025-700350fe46c7?auto=format&fit=crop&w=400&q=80'],
    ['Dr. Ananya Krishnamurthy', 'Orthopedics', 'MS (Ortho), Fellowship Arthroscopic Surgery', 800, 'OPD 210 (2nd Floor)', 15, 'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=400&q=80']
  ];

  for (const [name, departmentName, qualification, fee, room, avgMinutes, image] of doctors) {
    const department = await pool.query(
      `SELECT id FROM departments WHERE hospital_id = $1::uuid AND name = $2`,
      [hospitalId, departmentName]
    );
    if (!department.rows[0]) continue;
    await pool.query(
      `INSERT INTO doctors (department_id, hospital_id, name, email, phone, qualification,
                            experience, consultation_fee, room_number, avg_consultation_time,
                            rating, image, status)
       SELECT $1::uuid, $2::uuid, $3, $4, '+91 98765 43210', $5,
              '10+ years', $6, $7, $8, 4.8, $9, 'active'
       WHERE NOT EXISTS (SELECT 1 FROM doctors WHERE name = $3)`,
      [department.rows[0].id, hospitalId, name,
       `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@hospital.local`,
       qualification, fee, room, avgMinutes, image]
    );
  }
  console.log('Neon seed data completed');
}

seed()
  .catch((err) => {
    console.error(`Neon seed failed: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
