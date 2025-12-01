import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '../components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { PlusCircle, BookOpen, DollarSign, Users } from 'lucide-react';

const API_URL = process.env.REACT_APP_BACKEND_URL + "/api";

export default function Dashboard() {
  const { currentUser, userProfile } = useAuth();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  // Teacher State
  const [newCourse, setNewCourse] = useState({ title: '', description: '', price: 0, thumbnail: '', zoomLink: '' });
  const [openCreate, setOpenCreate] = useState(false);

  // Admin State
  const [allUsers, setAllUsers] = useState([]);

  useEffect(() => {
    if (userProfile) {
      fetchData();
    }
  }, [userProfile]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const token = await currentUser.getIdToken();
      const config = { headers: { Authorization: `Bearer ${token}` } };

      if (userProfile.role === 'teacher') {
        const res = await axios.get(`${API_URL}/courses/my-teaching`, config);
        setCourses(res.data);
      } else if (userProfile.role === 'student') {
        // Get enrolled courses (or all courses to browse if list is empty/feature)
        // For MVP dashboard, let's show "My Courses"
        const res = await axios.get(`${API_URL}/courses/enrolled`, config);
        setCourses(res.data);
      } else if (userProfile.role === 'admin') {
         // Fetch stats
         const usersRes = await axios.get(`${API_URL}/users`, config);
         setAllUsers(usersRes.data);
      }
    } catch (error) {
      console.error("Error fetching data", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      const token = await currentUser.getIdToken();
      await axios.post(`${API_URL}/courses`, {
        ...newCourse,
        teacherName: userProfile.displayName || currentUser.email,
        thumbnail: newCourse.thumbnail || 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=400'
      }, { headers: { Authorization: `Bearer ${token}` } });
      
      toast.success("Course created successfully!");
      setOpenCreate(false);
      fetchData();
    } catch (error) {
      toast.error("Failed to create course");
    }
  };

  if (!userProfile) return <div className="p-8">Loading profile...</div>;

  return (
    <div className="container py-8 space-y-8">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Dashboard</h1>
          <p className="text-gray-500">Welcome back, {userProfile.displayName || currentUser.email}</p>
        </div>
        {userProfile.role === 'teacher' && (
          <Dialog open={openCreate} onOpenChange={setOpenCreate}>
            <DialogTrigger asChild>
              <Button><PlusCircle className="mr-2 h-4 w-4" /> Create Course</Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[425px]">
              <DialogHeader>
                <DialogTitle>Create New Course</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateCourse} className="space-y-4 mt-4">
                <div className="grid gap-2">
                  <Label>Title</Label>
                  <Input value={newCourse.title} onChange={e => setNewCourse({...newCourse, title: e.target.value})} required />
                </div>
                <div className="grid gap-2">
                  <Label>Description</Label>
                  <Textarea value={newCourse.description} onChange={e => setNewCourse({...newCourse, description: e.target.value})} required />
                </div>
                <div className="grid gap-2">
                  <Label>Price ($)</Label>
                  <Input type="number" value={newCourse.price} onChange={e => setNewCourse({...newCourse, price: parseFloat(e.target.value)})} required />
                </div>
                <div className="grid gap-2">
                  <Label>Zoom Link (for live classes)</Label>
                  <Input value={newCourse.zoomLink} onChange={e => setNewCourse({...newCourse, zoomLink: e.target.value})} placeholder="https://zoom.us/..." />
                </div>
                <Button type="submit" className="w-full">Create</Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* --- ADMIN VIEW --- */}
      {userProfile.role === 'admin' && (
        <div className="space-y-6">
           <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{allUsers.length}</div>
                </CardContent>
              </Card>
           </div>
           
           <h2 className="text-xl font-bold">All Users</h2>
           <div className="border rounded-md">
             <table className="w-full text-sm text-left">
               <thead className="bg-gray-50 border-b">
                 <tr>
                   <th className="px-4 py-3">Email</th>
                   <th className="px-4 py-3">Name</th>
                   <th className="px-4 py-3">Role</th>
                 </tr>
               </thead>
               <tbody>
                 {allUsers.map(u => (
                   <tr key={u.id} className="border-b last:border-0">
                     <td className="px-4 py-3">{u.email}</td>
                     <td className="px-4 py-3">{u.displayName}</td>
                     <td className="px-4 py-3 capitalize">{u.role}</td>
                   </tr>
                 ))}
               </tbody>
             </table>
           </div>
        </div>
      )}

      {/* --- TEACHER VIEW --- */}
      {userProfile.role === 'teacher' && (
        <div className="space-y-6">
          <h2 className="text-xl font-bold">My Courses</h2>
          {loading ? <p>Loading...</p> : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {courses.map(course => (
                <Card key={course.id}>
                  <img src={course.thumbnail} alt={course.title} className="w-full h-40 object-cover rounded-t-lg" />
                  <CardHeader>
                    <CardTitle>{course.title}</CardTitle>
                    <CardDescription>{course.studentsCount || 0} Students Enrolled</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-gray-600 truncate">{course.description}</p>
                  </CardContent>
                  <CardFooter className="flex justify-between">
                     <span className="font-bold text-green-600">${course.price}</span>
                     <Link to={`/course/${course.id}`}>
                       <Button variant="outline">Manage</Button>
                     </Link>
                  </CardFooter>
                </Card>
              ))}
              {courses.length === 0 && <p className="text-gray-500 col-span-full">You haven't created any courses yet.</p>}
            </div>
          )}
        </div>
      )}

      {/* --- STUDENT VIEW --- */}
      {userProfile.role === 'student' && (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold">My Learning</h2>
            <Link to="/browse">
              <Button variant="secondary">Browse All Courses</Button>
            </Link>
          </div>
          
          {loading ? <p>Loading...</p> : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {courses.map(course => (
                <Card key={course.id}>
                  <img src={course.thumbnail} alt={course.title} className="w-full h-40 object-cover rounded-t-lg" />
                  <CardHeader>
                    <CardTitle>{course.title}</CardTitle>
                    <CardDescription>Instructor: {course.teacherName}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="w-full bg-gray-200 rounded-full h-2.5">
                      <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: '45%' }}></div>
                    </div>
                    <p className="text-xs text-right mt-1 text-gray-500">45% Complete</p>
                  </CardContent>
                  <CardFooter>
                     <Link to={`/course/${course.id}`} className="w-full">
                       <Button className="w-full">Continue Learning</Button>
                     </Link>
                  </CardFooter>
                </Card>
              ))}
              {courses.length === 0 && (
                 <div className="col-span-full text-center py-12 bg-gray-50 rounded-lg border border-dashed">
                   <BookOpen className="mx-auto h-12 w-12 text-gray-400" />
                   <h3 className="mt-2 text-sm font-semibold text-gray-900">No courses yet</h3>
                   <p className="mt-1 text-sm text-gray-500">Get started by enrolling in a course.</p>
                   <div className="mt-6">
                     <Link to="/browse">
                       <Button>Browse Courses</Button>
                     </Link>
                   </div>
                 </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
