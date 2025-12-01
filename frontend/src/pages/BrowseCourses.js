import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Link } from 'react-router-dom';

const API_URL = process.env.REACT_APP_BACKEND_URL + "/api";

export default function BrowseCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCourses = async () => {
      try {
        const res = await axios.get(`${API_URL}/courses`);
        setCourses(res.data);
      } catch (error) {
        console.error("Failed to fetch courses");
      } finally {
        setLoading(false);
      }
    };
    fetchCourses();
  }, []);

  return (
    <div className="container py-8">
      <h1 className="text-3xl font-bold mb-6">Browse Courses</h1>
      {loading ? <p>Loading...</p> : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {courses.map(course => (
            <Card key={course.id}>
              <img src={course.thumbnail} alt={course.title} className="w-full h-48 object-cover rounded-t-lg" />
              <CardHeader>
                <CardTitle>{course.title}</CardTitle>
                <CardDescription>By {course.teacherName}</CardDescription>
              </CardHeader>
              <CardContent>
                 <p className="line-clamp-2 text-sm text-gray-600">{course.description}</p>
              </CardContent>
              <CardFooter className="flex justify-between items-center">
                <span className="font-bold text-lg text-green-600">${course.price}</span>
                <Link to={`/course/${course.id}`}>
                  <Button>View Details</Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
