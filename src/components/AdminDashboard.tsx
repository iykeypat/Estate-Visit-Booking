import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import {
  LogOut,
  Search,
  MoreVertical,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  Users,
  CheckSquare,
  Trash2,
  Eye,
  BarChart3
} from 'lucide-react';
import type { Booking, BookingStats } from '@/types';

interface AdminDashboardProps {
  bookings: Booking[];
  stats: BookingStats | null;
  loading: boolean;
  onLogout: () => void;
  onUpdateStatus: (id: string, status: string, adminNotes?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onRefresh: (filters?: { status?: string; search?: string }) => void;
}

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  approved: 'bg-green-100 text-green-800 border-green-200',
  rejected: 'bg-red-100 text-red-800 border-red-200',
  completed: 'bg-blue-100 text-blue-800 border-blue-200'
};

const statusIcons: Record<string, React.ReactNode> = {
  pending: <Clock className="w-4 h-4" />,
  approved: <CheckCircle className="w-4 h-4" />,
  rejected: <XCircle className="w-4 h-4" />,
  completed: <CheckSquare className="w-4 h-4" />
};

export function AdminDashboard({
  bookings,
  stats,
  loading,
  onLogout,
  onUpdateStatus,
  onDelete,
  onRefresh
}: AdminDashboardProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [adminNotes, setAdminNotes] = useState('');

  useEffect(() => {
    onRefresh({ status: statusFilter, search: searchQuery });
  }, [statusFilter]);

  const handleSearch = () => {
    onRefresh({ status: statusFilter, search: searchQuery });
  };

  const handleStatusUpdate = async (id: string, status: string) => {
    await onUpdateStatus(id, status, adminNotes);
    setAdminNotes('');
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (timeString: string) => {
    const [hours, minutes] = timeString.split(':');
    const date = new Date();
    date.setHours(parseInt(hours), parseInt(minutes));
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-600 rounded-lg flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold text-gray-900">EstateVis Admin</h1>
                <p className="text-sm text-gray-500">Visitation Management</p>
              </div>
            </div>
            <Button variant="outline" onClick={onLogout} className="gap-2">
              <LogOut className="w-4 h-4" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Calendar className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Total</p>
                    <p className="text-2xl font-bold">{stats.total}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                    <Clock className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Pending</p>
                    <p className="text-2xl font-bold">{stats.pending}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <CheckCircle className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Approved</p>
                    <p className="text-2xl font-bold">{stats.approved}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                    <XCircle className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Rejected</p>
                    <p className="text-2xl font-bold">{stats.rejected}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <CheckSquare className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Completed</p>
                    <p className="text-2xl font-bold">{stats.completed}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <Users className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Today</p>
                    <p className="text-2xl font-bold">{stats.today}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Search by name, email, or phone..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSearch()}
                  className="pl-10"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full sm:w-40">
                  <SelectValue placeholder="Filter by status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Status</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="approved">Approved</SelectItem>
                  <SelectItem value="rejected">Rejected</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={handleSearch} variant="secondary">
                Search
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Bookings Table */}
        <Card>
          <CardHeader>
            <CardTitle>Booking Requests</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full mx-auto mb-4" />
                <p className="text-gray-500">Loading bookings...</p>
              </div>
            ) : bookings.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No bookings found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Visitor</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Date & Time</TableHead>
                      <TableHead>Purpose</TableHead>
                      <TableHead>Visitors</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Services</TableHead>
                      <TableHead className="w-10"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bookings.map(booking => (
                      <TableRow key={booking.id}>
                        <TableCell className="font-medium">{booking.full_name}</TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <p>{booking.email}</p>
                            <p className="text-gray-500">{booking.phone}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <p>{formatDate(booking.visit_date)}</p>
                            <p className="text-gray-500">{formatTime(booking.visit_time)}</p>
                          </div>
                        </TableCell>
                        <TableCell>{booking.purpose}</TableCell>
                        <TableCell>{booking.number_of_visitors}</TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className={statusColors[booking.status]}
                          >
                            <span className="flex items-center gap-1">
                              {statusIcons[booking.status]}
                              {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                            </span>
                          </Badge>
                        </TableCell>
                        <TableCell>
                          {booking.paid_services && booking.paid_services.length > 0 ? (
                            <Badge variant="outline" className="bg-emerald-100 text-emerald-800">
                              ${booking.paid_services
                                .filter(s => s.payment_status === 'succeeded')
                                .reduce((sum, s) => sum + s.amount, 0)
                                .toFixed(2)}
                            </Badge>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Dialog>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm">
                                  <MoreVertical className="w-4 h-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DialogTrigger asChild>
                                  <DropdownMenuItem>
                                    <Eye className="w-4 h-4 mr-2" />
                                    View Details
                                  </DropdownMenuItem>
                                </DialogTrigger>
                                {booking.status === 'pending' && (
                                  <>
                                    <DropdownMenuItem
                                      onClick={() => onUpdateStatus(booking.id, 'approved')}
                                    >
                                      <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                                      Approve
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => onUpdateStatus(booking.id, 'rejected')}
                                    >
                                      <XCircle className="w-4 h-4 mr-2 text-red-600" />
                                      Reject
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {booking.status === 'approved' && (
                                  <DropdownMenuItem
                                    onClick={() => onUpdateStatus(booking.id, 'completed')}
                                  >
                                    <CheckSquare className="w-4 h-4 mr-2 text-blue-600" />
                                    Mark Complete
                                  </DropdownMenuItem>
                                )}
                                <DropdownMenuItem
                                  onClick={() => onDelete(booking.id)}
                                  className="text-red-600"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Delete
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>

                            <DialogContent className="max-w-lg">
                              <DialogHeader>
                                <DialogTitle>Booking Details</DialogTitle>
                                <DialogDescription>
                                  Requested on {new Date(booking.created_at).toLocaleString()}
                                </DialogDescription>
                              </DialogHeader>
                              <div className="space-y-4 py-4">
                                <div className="grid grid-cols-2 gap-4">
                                  <div>
                                    <p className="text-sm text-gray-500">Full Name</p>
                                    <p className="font-medium">{booking.full_name}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Email</p>
                                    <p className="font-medium">{booking.email}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Phone</p>
                                    <p className="font-medium">{booking.phone}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Number of Visitors</p>
                                    <p className="font-medium">{booking.number_of_visitors}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Visit Date</p>
                                    <p className="font-medium">{formatDate(booking.visit_date)}</p>
                                  </div>
                                  <div>
                                    <p className="text-sm text-gray-500">Visit Time</p>
                                    <p className="font-medium">{formatTime(booking.visit_time)}</p>
                                  </div>
                                </div>
                                <div>
                                  <p className="text-sm text-gray-500">Purpose</p>
                                  <p className="font-medium">{booking.purpose}</p>
                                </div>
                                {booking.notes && (
                                  <div>
                                    <p className="text-sm text-gray-500">Notes</p>
                                    <p className="text-sm">{booking.notes}</p>
                                  </div>
                                )}
                                <div>
                                  <p className="text-sm text-gray-500">Status</p>
                                  <Badge
                                    variant="outline"
                                    className={statusColors[booking.status]}
                                  >
                                    {booking.status.charAt(0).toUpperCase() + booking.status.slice(1)}
                                  </Badge>
                                </div>
                                {booking.admin_notes && (
                                  <div>
                                    <p className="text-sm text-gray-500">Admin Notes</p>
                                    <p className="text-sm">{booking.admin_notes}</p>
                                  </div>
                                )}
                                
                                {/* Paid Services */}
                                {booking.paid_services && booking.paid_services.length > 0 && (
                                  <div className="border-t pt-4 mt-4">
                                    <p className="text-sm text-gray-500 mb-2">Paid Services</p>
                                    <div className="space-y-2">
                                      {booking.paid_services.map((service) => (
                                        <div 
                                          key={service.id} 
                                          className="flex justify-between items-center p-2 bg-gray-50 rounded"
                                        >
                                          <span className="text-sm">
                                            {service.service_type === 'private_car_pickup' 
                                              ? 'Private Car Pickup' 
                                              : 'Escort Service'}
                                          </span>
                                          <div className="flex items-center gap-3">
                                            <span className="text-sm font-medium">
                                              ${service.amount.toFixed(2)}
                                            </span>
                                            <Badge 
                                              variant="outline" 
                                              className={
                                                service.payment_status === 'succeeded' 
                                                  ? 'bg-green-100 text-green-800' 
                                                  : service.payment_status === 'pending'
                                                  ? 'bg-yellow-100 text-yellow-800'
                                                  : 'bg-red-100 text-red-800'
                                              }
                                            >
                                              {service.payment_status}
                                            </Badge>
                                          </div>
                                        </div>
                                      ))}
                                      <div className="flex justify-between items-center p-2 bg-emerald-50 rounded font-medium">
                                        <span>Total Paid</span>
                                        <span className="text-emerald-600">
                                          ${booking.paid_services
                                            .filter(s => s.payment_status === 'succeeded')
                                            .reduce((sum, s) => sum + s.amount, 0)
                                            .toFixed(2)}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                              <DialogFooter className="gap-2">
                                {booking.status === 'pending' && (
                                  <>
                                    <Button
                                      variant="outline"
                                      onClick={() => handleStatusUpdate(booking.id, 'rejected')}
                                      className="text-red-600"
                                    >
                                      <XCircle className="w-4 h-4 mr-2" />
                                      Reject
                                    </Button>
                                    <Button
                                      onClick={() => handleStatusUpdate(booking.id, 'approved')}
                                      className="bg-green-600 hover:bg-green-700"
                                    >
                                      <CheckCircle className="w-4 h-4 mr-2" />
                                      Approve
                                    </Button>
                                  </>
                                )}
                                {booking.status === 'approved' && (
                                  <Button
                                    onClick={() => handleStatusUpdate(booking.id, 'completed')}
                                    className="bg-blue-600 hover:bg-blue-700"
                                  >
                                    <CheckSquare className="w-4 h-4 mr-2" />
                                    Mark Complete
                                  </Button>
                                )}
                              </DialogFooter>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
