import React from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { ArrowRight, Code, Palette, TrendingUp, CheckCircle } from 'lucide-react';

export default function Landing() {
  return (
    <div className="flex flex-col min-h-screen">
      {/* Hero Section */}
      <section className="relative py-20 md:py-32 overflow-hidden">
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1565598621680-94ac0c22b148?auto=format&fit=crop&q=80" 
            alt="Students learning" 
            className="w-full h-full object-cover opacity-10"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/0 to-white/80" />
        </div>
        
        <div className="container relative z-10 px-4 md:px-6">
          <div className="flex flex-col items-center space-y-4 text-center">
            <div className="space-y-2">
              <h1 className="text-4xl font-extrabold tracking-tighter sm:text-5xl md:text-6xl lg:text-7xl bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-cyan-600">
                Master Your Future with ZenAegis
              </h1>
              <p className="mx-auto max-w-[700px] text-gray-600 md:text-xl dark:text-gray-400">
                The modern learning management system designed for students who want to excel and teachers who want to inspire.
              </p>
            </div>
            <div className="space-x-4">
              <Link to="/register">
                <Button size="lg" className="h-12 px-8">
                  Start Learning <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg" className="h-12 px-8">
                  Log In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-gray-50">
        <div className="container px-4 md:px-6">
          <div className="grid gap-12 lg:grid-cols-3">
            <div className="flex flex-col items-center space-y-4 text-center">
              <div className="p-4 bg-blue-100 rounded-full text-blue-600">
                <Code className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold">Coding Mastery</h3>
              <p className="text-gray-500">
                Learn the latest tech stacks from industry experts. Python, React, Firebase, and more.
              </p>
              <img 
                src="https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&q=60&w=400" 
                alt="Coding" 
                className="rounded-lg shadow-md mt-4 w-full h-48 object-cover" 
              />
            </div>
            <div className="flex flex-col items-center space-y-4 text-center">
              <div className="p-4 bg-purple-100 rounded-full text-purple-600">
                <Palette className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold">Creative Design</h3>
              <p className="text-gray-500">
                Unlock your creativity with courses on UI/UX, Graphic Design, and Digital Art.
              </p>
              <img 
                src="https://images.unsplash.com/photo-1587440871875-191322ee64b0?auto=format&fit=crop&q=60&w=400" 
                alt="Design" 
                className="rounded-lg shadow-md mt-4 w-full h-48 object-cover" 
              />
            </div>
            <div className="flex flex-col items-center space-y-4 text-center">
              <div className="p-4 bg-green-100 rounded-full text-green-600">
                <TrendingUp className="h-8 w-8" />
              </div>
              <h3 className="text-xl font-bold">Business Strategy</h3>
              <p className="text-gray-500">
                Master business analytics, management, and entrepreneurship skills.
              </p>
              <img 
                src="https://images.unsplash.com/photo-1664575602276-acd073f104c1?auto=format&fit=crop&q=60&w=400" 
                alt="Business" 
                className="rounded-lg shadow-md mt-4 w-full h-48 object-cover" 
              />
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-slate-900 text-white">
        <div className="container px-4 md:px-6 text-center">
          <h2 className="text-3xl font-bold tracking-tighter sm:text-4xl md:text-5xl">
            Ready to Start Your Journey?
          </h2>
          <p className="mx-auto max-w-[600px] text-gray-400 md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed mt-4 mb-8">
            Join thousands of students and teachers on ZenAegis today.
          </p>
          <Link to="/register">
            <Button size="lg" variant="secondary" className="h-12 px-8 text-slate-900 font-bold">
              Get Started Now
            </Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
