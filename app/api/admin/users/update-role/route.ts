import { NextRequest, NextResponse } from "next/server";
import { getRepositories } from "@/lib/repositories";
import { authenticateSession, extractSessionTokenFromRequest } from "@/lib/security/session";

export const runtime = "nodejs";

/**
 * POST /api/admin/users/update-role
 * Super admin endpoint to update a user's role
 */
export async function POST(request: NextRequest) {
  try {
    const token = extractSessionTokenFromRequest(request.headers);
    const authResult = await authenticateSession(token);
    
    // Only super_admin can update user roles
    if (!authResult.ok || authResult.session.role !== "super_admin") {
      return NextResponse.json(
        { error: "Unauthorized. Super admin access required." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { userEmail, newRole } = body;

    if (!userEmail || typeof userEmail !== "string") {
      return NextResponse.json(
        { error: "userEmail is required" },
        { status: 400 }
      );
    }

    const validRoles = [
      "guest",
      "customer",
      "partner",
      "agent",
      "property_owner",
      "property_manager",
      "operational_admin",
      "admin",
      "super_admin",
    ];

    if (!newRole || !validRoles.includes(newRole)) {
      return NextResponse.json(
        { error: `newRole must be one of: ${validRoles.join(", ")}` },
        { status: 400 }
      );
    }

    const repos = getRepositories();
    const user = await repos.users.getUserByEmail(userEmail.trim().toLowerCase());

    if (!user) {
      return NextResponse.json(
        { error: `User with email ${userEmail} not found` },
        { status: 404 }
      );
    }

    // Update user role
    const updatedUser = {
      ...user,
      role: newRole as typeof user.role,
      updatedAt: new Date().toISOString(),
    };

    await repos.users.saveUser(updatedUser);

    // Log the action in audit trail
    await repos.audit.append({
      actorUid: authResult.session.uid,
      actorRole: authResult.session.role,
      action: "user_role_updated",
      targetType: "user",
      targetId: user.uid,
      reason: `Updated ${userEmail} role from ${user.role} to ${newRole}`,
      beforeSummary: user.role,
      afterSummary: newRole,
    });

    return NextResponse.json({
      success: true,
      user: {
        uid: updatedUser.uid,
        email: updatedUser.email,
        displayName: updatedUser.displayName,
        role: updatedUser.role,
        status: updatedUser.status,
        updatedAt: updatedUser.updatedAt,
      },
    });
  } catch (error) {
    console.error("Error updating user role:", error);
    return NextResponse.json(
      { error: "Failed to update user role" },
      { status: 500 }
    );
  }
}
