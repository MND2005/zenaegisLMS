import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Video, Lock, DollarSign, Clock } from 'lucide-react';
import { toast } from 'sonner';

const API_URL = process.env.REACT_APP_BACKEND_URL + "/api";

export default function CourseDetail() {
  const { id } = useParams();
  const { currentUser, userProfile } = useAuth();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (userProfile && id) {
      checkEnrollment();
    }
  }, [userProfile, id]);

  const checkEnrollment = async () => {
    try {
      setLoading(true);
      const token = await currentUser.getIdToken();
      
      // First get list of all courses to find this one (public info)
      // In a real app, we'd have a public /courses/:id endpoint
      const res = await axios.get(`${API_URL}/courses`);
      const found = res.data.find(c => c.id === id);
      setCourse(found);

      // Check if enrolled
      if (userProfile.enrolledCourses && userProfile.enrolledCourses.includes(id)) {
        setIsEnrolled(true);
        // If enrolled, fetch full content (with zoom link)
        try {
           const fullRes = await axios.get(`${API_URL}/courses/${id}/content`, {
             headers: { Authorization: `Bearer ${token}` }
           });
           setCourse(fullRes.data);
        } catch (e) {
           console.log("Could not fetch full content yet");
        }
      } else if (userProfile.role === 'teacher' && found?.teacherId === userProfile.uid) {
        setIsEnrolled(true); // Teacher owns it
         const fullRes = await axios.get(`${API_URL}/courses/${id}/content`, {
             headers: { Authorization: `Bearer ${token}` }
           });
           setCourse(fullRes.data);
      }

    } catch (error) {
      console.error("Error", error);
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    // Manual payment mock
    // In real app, Stripe integration here
    const confirm = window.confirm(`Confirm payment of $${course.price}?`);
    if (confirm) {
      try {
        const token = await currentUser.getIdToken();
        await axios.post(`${API_URL}/courses/${id}/enroll`, {}, {
           headers: { Authorization: `Bearer ${token}` }
        });
        toast.success("Payment Successful! You are now enrolled.");
        setIsEnrolled(true);
        checkEnrollment(); // Refresh to get content
      } catch (error) {
        toast.error("Enrollment failed");
      }
    }
  };

  if (loading) return <div className="p-8">Loading...</div>;
  if (!course) return <div className="p-8">Course not found</div>;

  return (
    <div className="container py-8">
      <div className="grid md:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="md:col-span-2 space-y-6">
          <div className="relative h-[300px] rounded-xl overflow-hidden">
            <img src={course.thumbnail} className="w-full h-full object-cover" alt={course.title} />
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
               {isEnrolled ? (
                 <Button size="lg" className="gap-2 h-14 text-lg" onClick={() => window.open(course.zoomLink || '#', '_blank')}>
                   <Video className="h-6 w-6" /> Join Live Class
                 </Button>
               ) : (
                 <div className="text-white text-center">
                   <Lock className="h-12 w-12 mx-auto mb-2 opacity-80" />
                   <p className="text-xl font-bold">Enroll to Access Content</p>
                 </div>
               )}
            </div>
          </div>
          
          <div>
            <h1 className="text-3xl font-bold mb-2">{course.title}</h1>
            <p className="text-gray-500 mb-6">By {course.teacherName}</p>
            
            <div className="prose max-w-none">
              <h3 className="text-xl font-semibold mb-2">About this course</h3>
              <p className="text-gray-700 leading-relaxed">{course.description}</p>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle>Course Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-500 flex items-center"><DollarSign className="h-4 w-4 mr-2"/> Price</span>
                <span className="font-bold text-xl">${course.price}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-gray-500 flex items-center"><Clock className="h-4 w-4 mr-2"/> Duration</span>
                <span>Self-paced</span>
              </div>
              
              {!isEnrolled ? (
                <Button className="w-full text-lg py-6" onClick={handlePayment}>
                  Enroll Now
                </Button>
              ) : (
                <Button variant="outline" className="w-full" disabled>
                  Already Enrolled
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
