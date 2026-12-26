<?php

namespace App\Policies;

use App\Models\Report;
use App\Models\User;

class ReportPolicy
{
    /**
     * Determine whether the user can list reports (query is scoped by role in controller).
     */
    public function viewAny(User $user): bool
    {
        return in_array($user->role, User::ROLES, true);
    }

    /**
     * Determine whether the user can view a specific report.
     *
     * Admins can view any report; standard users can only view their own reports.
     */
    public function view(User $user, Report $report): bool
    {
        return $user->isAdmin() || (int) $report->user_id === (int) $user->id;
    }

    /**
     * Determine whether the user can create a report.
     */
    public function create(User $user): bool
    {
        return in_array($user->role, User::ROLES, true);
    }

    /**
     * Determine whether the user owns the report and it is still pending so it can be edited.
     */
    public function update(User $user, Report $report): bool
    {
        return (int) $report->user_id === (int) $user->id && $report->isPending();
    }

    /**
     * Determine whether the user owns the report and it is still pending so it can be deleted.
     */
    public function delete(User $user, Report $report): bool
    {
        return (int) $report->user_id === (int) $user->id && $report->isPending();
    }

    /**
     * Determine whether the user can update a report's moderation status and admin note.
     */
    public function updateStatus(User $user, Report $report): bool
    {
        return $user->isAdmin();
    }
}
