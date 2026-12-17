using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using StudentManagementAPI.Data;
using StudentManagementAPI.Models;
using Microsoft.AspNetCore.Authorization;
namespace StudentManagementAPI.Controllers;


[Authorize]
[ApiController]
[Route("api/[controller]")]
public class StudentsController : ControllerBase
{
    private readonly StudentDbContext _context;

    public StudentsController(StudentDbContext context)
    {
        _context = context;
    }

    // GET: api/Students
    [HttpGet]
    public async Task<ActionResult<IEnumerable<Student>>> GetStudents()
    {
        var students = await _context.Students
            .OrderByDescending(s => s.Id)
            .ToListAsync();

        return Ok(students);
    }

    // GET: api/Students/1
    [HttpGet("{id:int}")]
    public async Task<ActionResult<Student>> GetStudent(int id)
    {
        var student = await _context.Students.FindAsync(id);

        if (student is null)
            return NotFound(new { message = "Student not found." });

        return Ok(student);
    }

    // POST: api/Students
    [HttpPost]
    public async Task<ActionResult<Student>> CreateStudent(Student student)
    {
        student.Id = 0;
        student.CreatedAt = DateTime.UtcNow;

        if (await _context.Students.AnyAsync(s => s.Email == student.Email))
            return Conflict(new { message = "A student with this email already exists." });

        _context.Students.Add(student);
        await _context.SaveChangesAsync();

        return CreatedAtAction(nameof(GetStudent), new { id = student.Id }, student);
    }

    // POST: api/Students/1/upload-photo
    [HttpPost("{id:int}/upload-photo")]
    [Consumes("multipart/form-data")]
    public async Task<IActionResult> UploadPhoto(int id, IFormFile photo)
    {
        var student = await _context.Students.FindAsync(id);

        if (student is null)
            return NotFound(new { message = "Student not found." });

        if (photo == null || photo.Length == 0)
            return BadRequest(new { message = "Please select a photo." });

        // Allow only JPG, JPEG and PNG
        var allowedExtensions = new[] { ".jpg", ".jpeg", ".png" };

        var extension = Path.GetExtension(photo.FileName).ToLowerInvariant();

        if (!allowedExtensions.Contains(extension))
            return BadRequest(new { message = "Only JPG, JPEG and PNG files are allowed." });

        // Maximum file size: 5 MB
        if (photo.Length > 5 * 1024 * 1024)
            return BadRequest(new { message = "Photo size must be less than 5 MB." });

        // Create upload folder
        var uploadsFolder = Path.Combine(
            Directory.GetCurrentDirectory(),
            "wwwroot",
            "student-photos"
        );

        Directory.CreateDirectory(uploadsFolder);

        // Generate unique file name
        var fileName = $"{Guid.NewGuid()}{extension}";

        var filePath = Path.Combine(uploadsFolder, fileName);

        // Save photo
        using (var stream = new FileStream(filePath, FileMode.Create))
        {
            await photo.CopyToAsync(stream);
        }

        // Save photo path in database
        student.PhotoPath = $"/student-photos/{fileName}";

        await _context.SaveChangesAsync();

        return Ok(new
        {
            message = "Photo uploaded successfully.",
            photoPath = student.PhotoPath
        });
    }

    // PUT: api/Students/1
    [HttpPut("{id:int}")]
    public async Task<IActionResult> UpdateStudent(int id, Student updatedStudent)
    {
        if (id != updatedStudent.Id)
            return BadRequest(new { message = "Student ID does not match." });

        var student = await _context.Students.FindAsync(id);

        if (student is null)
            return NotFound(new { message = "Student not found." });

        if (await _context.Students.AnyAsync(s => s.Email == updatedStudent.Email && s.Id != id))
            return Conflict(new { message = "Another student already uses this email." });

        student.Name = updatedStudent.Name;
        student.Email = updatedStudent.Email;
        student.Phone = updatedStudent.Phone;
        student.Course = updatedStudent.Course;
        student.Address = updatedStudent.Address;
        student.Status = updatedStudent.Status;

        await _context.SaveChangesAsync();

        return NoContent();
    }

    // DELETE: api/Students/1
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteStudent(int id)
    {
        var student = await _context.Students.FindAsync(id);

        if (student is null)
            return NotFound(new { message = "Student not found." });

        _context.Students.Remove(student);
        await _context.SaveChangesAsync();

        return NoContent();
    }
}